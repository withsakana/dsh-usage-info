/**
 * Host half of dsh-usage-info.
 *
 * Owns the derived usage ledger, balance cache/refresh, persisted preferences
 * and the small authenticated local HTTP API used by the Client half.
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

import { foldSession } from './lib/usage.mjs'
import { priceUsage, summarizeCosts, roundPrecise } from './lib/pricing.mjs'
import { getPeakInfo } from './lib/peak.mjs'
import { defaultSettings, normalizeSettings, AUDIO_CHOICES } from './lib/settings.mjs'

const PACKAGE_ROOT = path.dirname(fileURLToPath(import.meta.url))
const PACKAGE_VERSION = '0.1.0'
const API_PREFIX = '/dsh-usage-info/api'
const AUDIO_PREFIX = '/dsh-usage-info/audio/'
const RELEVANT_EVENTS = new Set([
  'assistant/message', 'assistant/attempt', 'llm/retry-started',
  'request/header', 'model/selection', 'tool/call', 'web/deepseek-search-llm-request',
  'turn/end', 'session/title',
])

export const inject = ['sessionQuery', 'webServer']

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function shortError(error) {
  const value = error && typeof error === 'object' ? (error.message || error.code || error.name) : error
  return String(value || 'unknown').replace(/\s+/g, ' ').slice(0, 200)
}

function isLoopbackHostname(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '')
  if (host === 'localhost' || host.endsWith('.localhost') || host === '::1') return true
  const m = /^127\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host)
  return !!m && [m[1], m[2], m[3]].every((x) => Number(x) <= 255)
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function numberOrNull(value) {
  if (value === null || value === undefined || value === '') return null
  const num = Number(value)
  return Number.isFinite(num) ? num : null
}

export function apply(ctx) {
  const DSH_HOME = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  const PROFILE_DIR = process.env.DSH_PROFILE_DIR || path.join(DSH_HOME, 'profiles', 'desktop')
  const DATA_DIR = path.join(DSH_HOME, 'usage-info')
  const STATE_FILE = path.join(DATA_DIR, 'state.json')
  const BALANCE_CACHE_FILE = path.join(DATA_DIR, 'balance-cache.json')

  let settings = defaultSettings()
  let balanceCache = { version: 1, sources: {}, lastSource: null }
  let apiKeyFingerprint = null
  /** @type {Map<string, any>} */
  const sessions = new Map()
  const indexStatus = { ready: false, loading: false, error: null, indexedAt: 0, sessions: 0, failed: 0 }
  let revision = 1
  let disposed = false
  let refreshQueue = Promise.resolve()
  let dirtyTimer = null
  let balanceRetryTimer = null
  let balanceFailureCount = 0
  const dirtySessions = new Set()
  let refreshAllStarted = false
  let audioBytes = null

  // lastOutcome is intentionally separate from the cache: the cache is only
  // replaced after a successful fetch, which makes transient failures safe.
  let balanceRuntime = {
    source: null,
    lastOutcome: null,
    lastErrorCode: null,
    lastAttemptAt: 0,
    inFlight: null,
  }

  const cleanups = []
  function own(disposer) {
    if (typeof disposer === 'function') cleanups.push(disposer)
  }

  function logWarn(message, error) {
    try {
      console.warn('[dsh-usage-info] ' + message + (error ? ': ' + shortError(error) : ''))
    } catch {}
  }

  function bumpRevision() {
    revision += 1
  }

  function readJson(file) {
    try {
      return JSON.parse(fs.readFileSync(file, 'utf8'))
    } catch {
      return null
    }
  }

  function writeJson(file, value) {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true })
      const temp = file + '.' + process.pid + '.' + Date.now() + '.tmp'
      fs.writeFileSync(temp, JSON.stringify(value, null, 2), 'utf8')
      try {
        fs.renameSync(temp, file)
      } catch (firstError) {
        try { fs.unlinkSync(file) } catch {}
        fs.renameSync(temp, file)
      }
    } catch (error) {
      logWarn('write failed for ' + path.basename(file), error)
    }
  }

  function loadPersistentFiles() {
    try { fs.mkdirSync(DATA_DIR, { recursive: true }) } catch (error) { logWarn('cannot create data directory', error) }
    const saved = readJson(STATE_FILE)
    if (saved && saved.settings) {
      try {
        settings = normalizeSettings(saved.settings)
      } catch (error) {
        logWarn('saved settings were invalid; defaults restored in memory', error)
        settings = defaultSettings()
      }
    }
    const cache = readJson(BALANCE_CACHE_FILE)
    if (cache && cache.sources && typeof cache.sources === 'object') {
      const sources = {}
      for (const name of ['apiKey', 'account']) {
        const item = cache.sources[name]
        if (!item || typeof item !== 'object') continue
        if (!Number.isFinite(Number(item.total)) || !Number.isFinite(Number(item.fetchedAt))) continue
        sources[name] = {
          currency: String(item.currency || 'CNY').toUpperCase().slice(0, 8),
          total: roundPrecise(Number(item.total)),
          granted: numberOrNull(item.granted),
          toppedUp: numberOrNull(item.toppedUp),
          fetchedAt: Number(item.fetchedAt),
          fingerprint: typeof item.fingerprint === 'string' ? item.fingerprint : undefined,
        }
      }
      let lastSource = null
      if ((cache.lastSource === 'apiKey' || cache.lastSource === 'account') && sources[cache.lastSource]) {
        lastSource = cache.lastSource
      } else {
        let latest = -1
        for (const name of ['apiKey', 'account']) {
          if (sources[name] && sources[name].fetchedAt > latest) {
            latest = sources[name].fetchedAt
            lastSource = name
          }
        }
      }
      balanceCache = { version: 1, sources, lastSource }
    }
  }

  function persistSettings() {
    writeJson(STATE_FILE, { version: 1, settings })
  }

  function persistBalanceCache() {
    writeJson(BALANCE_CACHE_FILE, balanceCache)
  }

  function optionalService(name) {
    try {
      if (typeof ctx.get === 'function') return ctx.get(name)
    } catch {}
    try { return ctx[name] } catch { return undefined }
  }

  async function optionalCredential(ref) {
    const credentials = optionalService('credentials')
    if (!credentials || typeof credentials.resolve !== 'function') return { value: null, error: 'no-credentials-service' }
    let lastError = null
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const credential = await credentials.resolve(ref)
        const value = credential && typeof credential === 'object' ? (credential.value ?? credential.secret ?? null) : null
        return { value: value || null, error: null }
      } catch (error) {
        lastError = error
        if (attempt === 0) await delay(700)
      }
    }
    return { value: null, error: 'credentials-error' }
  }

  function parseBalanceInfo(info) {
    if (!info || typeof info !== 'object') return null
    const total = numberOrNull(info.total_balance)
    if (total === null) return null
    return {
      currency: String(info.currency || 'CNY').toUpperCase().slice(0, 8),
      total: roundPrecise(total),
      granted: numberOrNull(info.granted_balance),
      toppedUp: numberOrNull(info.topped_up_balance),
    }
  }

  async function fetchApiKeyBalance(key) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 12000)
    try {
      const response = await fetch('https://api.deepseek.com/user/balance', {
        method: 'GET',
        headers: { Authorization: 'Bearer ' + key, Accept: 'application/json' },
        signal: controller.signal,
      })
      if (!response.ok) {
        return { ok: false, errorCode: response.status === 401 || response.status === 403 ? 'unauthorized' : (response.status === 429 ? 'rate-limit' : 'http-error') }
      }
      const body = await response.json()
      const infos = Array.isArray(body && body.balance_infos) ? body.balance_infos : []
      const picked = infos.find((entry) => String(entry && entry.currency || '').toUpperCase() === 'CNY')
        || infos.find((entry) => parseBalanceInfo(entry) !== null)
      const parsed = parseBalanceInfo(picked)
      if (!parsed) return { ok: false, errorCode: 'invalid-response' }
      return { ok: true, data: { ...parsed, fetchedAt: Date.now() } }
    } catch (error) {
      return { ok: false, errorCode: error && error.name === 'AbortError' ? 'timeout' : 'network' }
    } finally {
      clearTimeout(timer)
    }
  }

  function accountWallets(result) {
    if (!result || result.status !== 'ready') return null
    const normalizeWallet = (wallet) => {
      if (!wallet || typeof wallet !== 'object') return null
      const balance = numberOrNull(wallet.balance)
      if (balance === null) return null
      return { currency: String(wallet.currency || 'CNY').toUpperCase(), balance }
    }
    const rechargeWallets = (Array.isArray(result.value) ? result.value : []).map(normalizeWallet).filter(Boolean)
    const bonusWallets = (Array.isArray(result.bonusWallets) ? result.bonusWallets : []).map(normalizeWallet).filter(Boolean)
    const all = rechargeWallets.concat(bonusWallets)
    if (all.length === 0) return null
    const nonzero = all.filter((wallet) => wallet.balance > 0)
    const chosen = nonzero.find((wallet) => wallet.currency === 'CNY') || nonzero[0]
      || all.find((wallet) => wallet.currency === 'CNY') || all[0]
    const currency = chosen.currency
    const sum = (walletList) => walletList
      .filter((wallet) => wallet.currency === currency)
      .reduce((total, wallet) => total + wallet.balance, 0)
    const toppedUp = sum(rechargeWallets)
    const granted = sum(bonusWallets)
    return { currency, total: roundPrecise(toppedUp + granted), granted: roundPrecise(granted), toppedUp: roundPrecise(toppedUp) }
  }

  async function fetchAccountBalance() {
    const account = optionalService('deepseekAccount')
    if (!account || typeof account.getBalance !== 'function') return { ok: false, errorCode: 'account-service' }
    const client = {
      version: String(process.env.DSH_CLIENT_VERSION || process.env.DSH_VERSION || '') || 'unknown',
      locale: String(process.env.DSH_LOCALE || '') || 'zh_CN',
      timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
    }
    let timer
    try {
      const timeout = new Promise((resolve) => { timer = setTimeout(() => resolve({ __timeout: true }), 15000) })
      const result = await Promise.race([account.getBalance(client), timeout])
      if (!result || result.__timeout) return { ok: false, errorCode: result && result.__timeout ? 'timeout' : 'not-signed-in' }
      if (result.status !== 'ready') return { ok: false, errorCode: result.status === 'signed-out' ? 'not-signed-in' : 'account-not-ready' }
      const valid = accountWallets(result)
      if (!valid) return { ok: false, errorCode: 'account-no-wallet' }
      return { ok: true, data: { ...valid, fetchedAt: Date.now() } }
    } catch {
      return { ok: false, errorCode: 'account-error' }
    } finally {
      if (timer) clearTimeout(timer)
    }
  }

  async function refreshBalance() {
    if (balanceRuntime.inFlight) return balanceRuntime.inFlight
    const job = (async () => {
      try {
        const keyResult = await optionalCredential('DEEPSEEK_API_KEY')
        if (keyResult.value) {
          balanceRuntime.source = 'apiKey'
          const fingerprint = createHash('sha256').update(String(keyResult.value)).digest('hex').slice(0, 24)
          apiKeyFingerprint = fingerprint
          const result = await fetchApiKeyBalance(keyResult.value)
          if (result.ok) {
            balanceCache.sources.apiKey = { ...result.data, fingerprint }
            balanceCache.lastSource = 'apiKey'
            persistBalanceCache()
            balanceRuntime.lastOutcome = 'success'
            balanceRuntime.lastErrorCode = null
          } else {
            balanceRuntime.lastOutcome = 'failure'
            balanceRuntime.lastErrorCode = result.errorCode
          }
        } else {
          balanceRuntime.source = 'account'
          const result = await fetchAccountBalance()
          if (result.ok) {
            balanceCache.sources.account = { ...result.data }
            balanceCache.lastSource = 'account'
            persistBalanceCache()
            balanceRuntime.lastOutcome = 'success'
            balanceRuntime.lastErrorCode = null
          } else {
            balanceRuntime.lastOutcome = 'failure'
            balanceRuntime.lastErrorCode = result.errorCode
          }
        }
      } catch (error) {
        balanceRuntime.lastOutcome = 'failure'
        balanceRuntime.lastErrorCode = 'unexpected'
        logWarn('balance refresh failed', error)
      } finally {
        balanceRuntime.lastAttemptAt = Date.now()
        balanceRuntime.inFlight = null
        if (balanceRuntime.lastOutcome === 'success') {
          balanceFailureCount = 0
          if (balanceRetryTimer) {
            clearTimeout(balanceRetryTimer)
            balanceRetryTimer = null
          }
        } else if (balanceRuntime.lastOutcome === 'failure') {
          balanceFailureCount += 1
          scheduleBalanceRetry()
        }
        bumpRevision()
      }
    })()
    balanceRuntime.inFlight = job
    return job
  }

  function scheduleBalanceRetry() {
    if (disposed || balanceFailureCount < 1 || balanceFailureCount > 3) return
    const delays = [2000, 8000, 20000]
    if (balanceRetryTimer) clearTimeout(balanceRetryTimer)
    balanceRetryTimer = setTimeout(() => {
      balanceRetryTimer = null
      if (!disposed) void refreshBalance()
    }, delays[balanceFailureCount - 1])
    if (balanceRetryTimer.unref) balanceRetryTimer.unref()
  }

  function balanceView(now = Date.now()) {
    const source = balanceRuntime.source
    let data = null
    if (source === 'apiKey') {
      const cached = balanceCache.sources.apiKey
      // Before the first key lookup completes we may show the last successful
      // cached key balance. Once the key is known, its fingerprint must match.
      if (cached && (apiKeyFingerprint === null || cached.fingerprint === apiKeyFingerprint)) data = cached
    } else if (source === 'account') {
      data = balanceCache.sources.account || null
    }
    const refreshing = !!balanceRuntime.inFlight
    const outcome = balanceRuntime.lastOutcome
    const code = balanceRuntime.lastErrorCode
    let status
    if (outcome === 'success') status = refreshing ? 'refreshing' : 'ok'
    else if (outcome === 'failure') status = data ? 'stale' : (/not-signed-in|no-credentials-service|account-service|account-not-ready|account-no-wallet/.test(code || '') ? 'unconfigured' : 'unavailable')
    else status = 'loading'
    return {
      source,
      status,
      refreshing,
      data: data ? clone(data) : null,
      lastAttemptAt: balanceRuntime.lastAttemptAt,
      lastErrorCode: code,
      checkedAt: now,
    }
  }

  function readWhaleState() {
    const installedPath = path.join(PROFILE_DIR, 'node_modules', 'dsh-whale-widget', 'package.json')
    const installed = fs.existsSync(installedPath)
    const sizeFile = path.join(DSH_HOME, '.dshw-size.json')
    const ledgerFile = path.join(DSH_HOME, '.dshw-usage.json')
    const size = readJson(sizeFile)
    const ledger = readJson(ledgerFile)
    const taskEndSetting = ledger && ledger.settings && ledger.settings.taskEnd
    const taskEndExplicit = !!(taskEndSetting && typeof taskEndSetting.on === 'boolean')
    const masterSound = !(size && size.sound === false)
    const taskEndOn = taskEndExplicit ? taskEndSetting.on : true // whale's factory default
    const turnCostOn = !(size && (size.turnCostOn === false || size.bubbleOn === false))
    return {
      installed,
      soundActive: installed && masterSound && taskEndOn,
      bubbleActive: installed && turnCostOn,
      taskEndExplicit,
      readable: !!size && !!ledger,
    }
  }

  function enrichSession(session) {
    const contributions = []
    const byTurn = new Map()
    for (const raw of session.contributions) {
      const usage = raw.usage
      const priced = priceUsage(usage, raw.model, raw.time, settings.prices, settings.peak)
      const entry = {
        uid: raw.uid,
        seq: raw.seq,
        time: raw.time,
        turn: raw.turn,
        step: raw.step,
        kind: raw.kind,
        provider: raw.provider,
        model: raw.model,
        inputTokens: usage.inputTokens,
        cacheReadTokens: usage.cacheReadTokens,
        cacheWriteTokens: usage.cacheWriteTokens,
        outputTokens: usage.outputTokens,
        reasoningTokens: usage.reasoningTokens,
        reasoningReported: usage.reasoningReported,
        totalTokens: usage.totalTokens,
        costCny: priced.amount,
        costStatus: priced.status,
        pricePeak: priced.peak === true,
      }
      contributions.push(entry)
      if (!byTurn.has(entry.turn)) byTurn.set(entry.turn, [])
      byTurn.get(entry.turn).push(entry)
    }

    const turns = session.turnEnds.map((turnEnd) => {
      const list = byTurn.get(turnEnd.turn) || []
      const summary = summarizeCosts(list)
      let inputTokens = 0
      let cacheReadTokens = 0
      let cacheWriteTokens = 0
      let outputTokens = 0
      let reasoningTokens = 0
      let totalTokens = 0
      for (const item of list) {
        inputTokens += item.inputTokens
        cacheReadTokens += item.cacheReadTokens
        cacheWriteTokens += item.cacheWriteTokens
        outputTokens += item.outputTokens
        reasoningTokens += item.reasoningTokens
        totalTokens += item.totalTokens
      }
      return {
        turn: turnEnd.turn,
        time: turnEnd.time,
        seq: turnEnd.seq,
        kind: turnEnd.kind,
        messageId: turnEnd.messageId || null,
        completed: turnEnd.kind === 'completed',
        inputTokens,
        cacheReadTokens,
        cacheWriteTokens,
        outputTokens,
        reasoningTokens,
        totalTokens,
        calls: list.length,
        pricedCalls: summary.priced,
        unpricedCalls: summary.unpriced,
        costCny: summary.cost,
        costStatus: summary.status,
      }
    })

    return {
      id: session.id,
      title: session.title,
      createdAt: session.createdAt,
      cwd: session.cwd,
      origin: session.origin,
      parentSession: session.parentSession,
      delegationDepth: session.delegationDepth,
      isSubagent: session.isSubagent,
      inheritedEventCount: session.inheritedEventCount,
      eventCount: session.eventCount,
      latestTime: session.latestTime,
      contributions,
      requests: session.requests,
      searches: session.searches,
      turns,
      warnings: session.warnings,
    }
  }

  function snapshot() {
    const now = Date.now()
    const enriched = []
    for (const session of sessions.values()) enriched.push(enrichSession(session))
    enriched.sort((a, b) => (b.latestTime || 0) - (a.latestTime || 0))
    return {
      version: PACKAGE_VERSION,
      revision,
      generatedAt: now,
      timezone: 'Asia/Shanghai',
      currency: 'CNY',
      settings: clone(settings),
      balance: balanceView(now),
      whale: readWhaleState(),
      peak: getPeakInfo(now, settings.peak),
      index: { ...indexStatus },
      sessions: enriched,
    }
  }

  async function loadSessionById(id) {
    try {
      const record = await ctx.sessionQuery.readSession(id)
      const folded = foldSession(record)
      if (!folded.id) return
      sessions.set(folded.id, folded)
      indexStatus.sessions = sessions.size
      indexStatus.error = null
    } catch (error) {
      indexStatus.failed += 1
      logWarn('could not read session ' + String(id).slice(0, 80), error)
    }
  }

  function enqueue(task) {
    refreshQueue = refreshQueue.then(task).catch((error) => {
      logWarn('session refresh queue failed', error)
    })
    return refreshQueue
  }

  async function refreshAllSessions() {
    if (refreshAllStarted) return
    refreshAllStarted = true
    indexStatus.loading = true
    indexStatus.error = null
    bumpRevision()
    await enqueue(async () => {
      try {
        const records = await ctx.sessionQuery.listSessions()
        indexStatus.totalSessions = records.length
        let cursor = 0
        const worker = async () => {
          while (cursor < records.length && !disposed) {
            const record = records[cursor++]
            const id = record && record.header && record.header.id
            if (id) await loadSessionById(id)
            // Give pending socket I/O (especially the startup balance request)
            // a chance to run between expensive session decodes.
            await delay(0)
          }
        }
        await Promise.all([worker(), worker(), worker()])
        if (!disposed) indexStatus.ready = true
      } catch (error) {
        indexStatus.error = 'session-query-failed'
        indexStatus.ready = true
        logWarn('session list failed', error)
      } finally {
        indexStatus.loading = false
        indexStatus.indexedAt = Date.now()
        indexStatus.sessions = sessions.size
        bumpRevision()
      }
    })
  }

  function scheduleSession(id) {
    if (!id || disposed) return
    dirtySessions.add(String(id))
    if (dirtyTimer) return
    dirtyTimer = setTimeout(() => {
      dirtyTimer = null
      if (disposed) return
      const ids = [...dirtySessions]
      dirtySessions.clear()
      enqueue(async () => {
        for (const sessionId of ids) {
          if (disposed) break
          await loadSessionById(sessionId)
        }
        if (!disposed) bumpRevision()
      })
    }, 450)
    if (dirtyTimer.unref) dirtyTimer.unref()
  }

  function rejectRequest(req, res) {
    const deny = (code) => {
      try { res.statusCode = code; res.end() } catch {}
      return true
    }
    const headers = req && req.headers ? req.headers : {}
    const site = String(headers['sec-fetch-site'] || '').toLowerCase()
    if (site === 'cross-site') return deny(403)
    try {
      const hostUrl = new URL('http://' + String(headers.host || ''))
      const origin = headers.origin
      if (origin) {
        const originUrl = new URL(origin)
        if (originUrl.host.toLowerCase() !== hostUrl.host.toLowerCase()) return deny(403)
      }
      const method = String(req.method || 'GET').toUpperCase()
      if ((method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE') && !isLoopbackHostname(hostUrl.hostname)) {
        return deny(403)
      }
    } catch {
      return deny(403)
    }
    const connection = optionalService('connection')
    if (connection && typeof connection.requestRejection === 'function') {
      try {
        const rejected = connection.requestRejection(req)
        if (rejected) return deny(typeof rejected === 'number' ? rejected : 403)
      } catch {
        return deny(403)
      }
    }
    return false
  }

  function sendJson(res, status, value) {
    const payload = Buffer.from(JSON.stringify(value), 'utf8')
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': String(payload.length),
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(payload)
  }

  async function readJsonBody(req, limit = 512 * 1024) {
    const chunks = []
    let size = 0
    for await (const chunk of req) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      size += buffer.length
      if (size > limit) throw new Error('body-too-large')
      chunks.push(buffer)
    }
    if (size === 0) return {}
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  }

  function registerRoute(pathname, handler) {
    return ctx.webServer.register({
      kind: 'exact',
      path: pathname,
      handler: async (req, res) => {
        try {
          if (rejectRequest(req, res)) return
          await handler(req, res)
        } catch (error) {
          logWarn('HTTP handler failed for ' + pathname, error)
          if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'internal' })
          else { try { res.end() } catch {} }
        }
      },
    })
  }

  function registerRoutes() {
    own(registerRoute(API_PREFIX + '/revision', async (req, res) => {
      if (req.method !== 'GET') return sendJson(res, 405, { ok: false, error: 'method' })
      sendJson(res, 200, { revision, generatedAt: Date.now(), version: PACKAGE_VERSION })
    }))

    own(registerRoute(API_PREFIX + '/snapshot', async (req, res) => {
      if (req.method !== 'GET') return sendJson(res, 405, { ok: false, error: 'method' })
      sendJson(res, 200, snapshot())
    }))

    own(registerRoute(API_PREFIX + '/settings', async (req, res) => {
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'method' })
      let parsed
      try { parsed = await readJsonBody(req) } catch { return sendJson(res, 400, { ok: false, error: 'invalid-json' }) }
      let next
      try { next = normalizeSettings(parsed) } catch (error) {
        return sendJson(res, 400, { ok: false, error: 'invalid-settings', field: shortError(error) })
      }
      settings = next
      persistSettings()
      bumpRevision()
      sendJson(res, 200, { ok: true, revision })
    }))

    own(registerRoute(API_PREFIX + '/refresh-balance', async (req, res) => {
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'method' })
      // Let the request finish after the attempt. Failed network calls never
      // reject this endpoint; they become a stale/cached balance result.
      await refreshBalance()
      sendJson(res, 200, { ok: true, revision })
    }))

    own(registerRoute(API_PREFIX + '/refresh-index', async (req, res) => {
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'method' })
      if (!indexStatus.loading) {
        refreshAllStarted = false
        indexStatus.failed = 0
        void refreshAllSessions()
      }
      sendJson(res, 200, { ok: true, revision })
    }))

    for (const choice of AUDIO_CHOICES) {
      own(registerRoute(AUDIO_PREFIX + choice, async (req, res) => {
        const method = String(req.method || 'GET').toUpperCase()
        if (method !== 'GET' && method !== 'HEAD') return sendJson(res, 405, { ok: false, error: 'method' })
        if (!audioBytes) audioBytes = new Map()
        let bytes = audioBytes.get(choice)
        if (!bytes) {
          try {
            bytes = fs.readFileSync(path.join(PACKAGE_ROOT, 'assets', choice + '.wav'))
            audioBytes.set(choice, bytes)
          } catch {
            return sendJson(res, 404, { ok: false, error: 'audio-missing' })
          }
        }
        res.writeHead(200, {
          'Content-Type': 'audio/wav',
          'Content-Length': String(bytes.length),
          'Cache-Control': 'private, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
        })
        res.end(method === 'HEAD' ? undefined : bytes)
      }))
    }
  }

  function loadInitialState() {
    loadPersistentFiles()
    if (balanceCache.lastSource && balanceCache.sources[balanceCache.lastSource]) {
      balanceRuntime.source = balanceCache.lastSource
      balanceRuntime.lastOutcome = 'success'
    }
    bumpRevision()
  }

  loadInitialState()

  // Context-owned resources and subscriptions. Everything is collected so a
  // plugin unload is deterministic.
  try {
    registerRoutes()
  } catch (error) {
    logWarn('route registration failed', error)
  }

  try {
    own(ctx.on('session/event', (session, event) => {
      if (!session || !event || !RELEVANT_EVENTS.has(event.type)) return
      scheduleSession(session.id)
    }))
  } catch (error) {
    logWarn('session event subscription failed', error)
  }

  try {
    own(ctx.on('credentials/reference-updated', (ref) => {
      const name = ref && typeof ref === 'object' ? (ref.name || ref.key || ref.ref) : ref
      if (String(name || '').includes('DEEPSEEK_API_KEY')) void refreshBalance()
    }))
  } catch {}

  try {
    own(ctx.on('deepseek-account/signed-out', () => { void refreshBalance() }))
  } catch {}

  const balanceTimer = setInterval(() => {
    if (!disposed) void refreshBalance()
  }, 60000)
  if (balanceTimer.unref) balanceTimer.unref()
  own(() => clearInterval(balanceTimer))

  own(() => {
    if (dirtyTimer) clearTimeout(dirtyTimer)
    dirtyTimer = null
    if (balanceRetryTimer) clearTimeout(balanceRetryTimer)
    balanceRetryTimer = null
  })

  ctx.effect(() => () => {
    disposed = true
    for (const dispose of cleanups.splice(0)) {
      try { dispose() } catch {}
    }
  }, 'dsh-usage-info: host resources')

  // Start the balance request first. The cached balance is already visible
  // from loadInitialState(), and this refresh replaces it as soon as the
  // network answers; the history index follows after a short head start.
  void refreshBalance()
  const initialIndexTimer = setTimeout(() => {
    if (!disposed) void refreshAllSessions()
  }, 300)
  if (initialIndexTimer.unref) initialIndexTimer.unref()
  own(() => clearTimeout(initialIndexTimer))
}
