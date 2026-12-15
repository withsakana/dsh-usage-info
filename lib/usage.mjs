/**
 * Canonical usage folding for DSH Session logs.
 *
 * DSH's TokenUsage contract (0.3.0-rc.2) is explicit:
 * - inputTokens is UN-CACHED input only;
 * - cacheReadTokens and cacheWriteTokens are disjoint input buckets;
 * - reasoningTokens is a subset of outputTokens.
 *
 * The replacement rules below mirror the built-in `tokenUsage` Session
 * projection: an `assistant/message`/`assistant/attempt` sample replaces the
 * previous sample of the same step; `llm/retry-started` starts a new sample.
 * This keeps retry billing and duplicate settlements from being double counted.
 */

function isCount(value) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

export function normalizeUsage(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  if (!isCount(raw.inputTokens) || !isCount(raw.outputTokens)) return null
  const cacheReadTokens = raw.cacheReadTokens === undefined ? 0 : raw.cacheReadTokens
  const cacheWriteTokens = raw.cacheWriteTokens === undefined ? 0 : raw.cacheWriteTokens
  const reasoningTokens = raw.reasoningTokens === undefined ? 0 : raw.reasoningTokens
  if (!isCount(cacheReadTokens) || !isCount(cacheWriteTokens) || !isCount(reasoningTokens)) return null
  if (reasoningTokens > raw.outputTokens) return null
  const totalTokens = raw.inputTokens + cacheReadTokens + cacheWriteTokens + raw.outputTokens
  if (!Number.isSafeInteger(totalTokens)) return null
  let providerTotalTokens = null
  if (isCount(raw.totalTokens)) providerTotalTokens = raw.totalTokens
  return {
    inputTokens: raw.inputTokens,
    cacheReadTokens,
    cacheWriteTokens,
    outputTokens: raw.outputTokens,
    reasoningTokens,
    totalTokens,
    providerTotalTokens,
    reasoningReported: raw.reasoningTokens !== undefined,
    cacheReadReported: raw.cacheReadTokens !== undefined,
    cacheWriteReported: raw.cacheWriteTokens !== undefined,
  }
}

export function usageTotal(usage) {
  return Number(usage && usage.totalTokens) || 0
}

function usageFingerprint(u) {
  return [u.inputTokens, u.cacheReadTokens, u.cacheWriteTokens, u.outputTokens, u.reasoningTokens].join(':')
}

/** Last usage chunk embedded in an AssistantStreamRecord[]. */
export function usageFromStream(stream) {
  if (!Array.isArray(stream)) return null
  for (let i = stream.length - 1; i >= 0; i--) {
    const item = stream[i]
    if (!item || typeof item !== 'object') continue
    const inner = item.chunk && typeof item.chunk === 'object' ? item.chunk : item
    if (inner.usage && typeof inner.usage === 'object') return inner.usage
    if (item.usage && typeof item.usage === 'object') return item.usage
  }
  return null
}

function usageFromEvent(event) {
  const data = event && event.data
  if (!data || typeof data !== 'object') return null
  if (event.type === 'assistant/message' && data.usage) return data.usage
  if (event.type === 'assistant/message' || event.type === 'assistant/attempt') {
    return usageFromStream(data.stream)
  }
  return null
}

function routeOfSource(source) {
  if (!source || typeof source !== 'object') return null
  if (typeof source.model !== 'string' || !source.model) return null
  return { provider: typeof source.provider === 'string' ? source.provider : '', model: source.model }
}

function routeFromEvent(event) {
  if (!event || typeof event !== 'object') return null
  const d = event.data || {}
  if (event.type === 'assistant/message') return routeOfSource(d.message && d.message.source)
  if (event.type === 'request/header') {
    const config = d.header && d.header.config
    if (config && typeof config.model === 'string' && config.model) {
      return { provider: typeof config.provider === 'string' ? config.provider : '', model: config.model }
    }
  }
  if (event.type === 'model/selection' && typeof d.model === 'string' && d.model) {
    return { provider: typeof d.provider === 'string' ? d.provider : '', model: d.model }
  }
  return null
}

function titleFromEvents(events) {
  let title = ''
  for (const event of events) {
    if (event && event.type === 'session/title' && event.data && typeof event.data.title === 'string') {
      title = event.data.title.trim()
    }
  }
  return title
}

/**
 * Fold one SessionLogSnapshot (or a compatible minimal fixture) into the
 * plugin's usage ledger. Fork-inherited events are intentionally excluded from
 * counts because they were already accounted for by the parent Session.
 */
export function foldSession(snapshot, record) {
  const safe = snapshot && typeof snapshot === 'object' ? snapshot : {}
  const header = safe.session && typeof safe.session === 'object' ? safe.session : {}
  const allEvents = Array.isArray(safe.events) ? safe.events : []
  const inherited = Number.isSafeInteger(safe.inheritedEventCount) && safe.inheritedEventCount > 0
    ? Math.min(safe.inheritedEventCount, allEvents.length)
    : 0
  const events = allEvents.slice(inherited)
  const id = String(header.id || (record && record.header && record.header.id) || '')
  const createdAt = Number(header.createdAt) || 0

  let route = { provider: '', model: '' }
  // A fork can inherit its request header before its own event suffix begins.
  for (let i = 0; i < inherited; i++) {
    const r = routeFromEvent(allEvents[i])
    if (r) route = r
  }

  const active = new Map()
  let last = null
  const requests = []
  const searches = []
  const turnEnds = []
  const finalMessageIds = new Map()
  const warnings = []
  const warn = (code, event, detail) => {
    if (warnings.length < 30) warnings.push({ code, seq: event && event.seq, turn: event && event.data && event.data.turn, detail })
  }

  for (const event of events) {
    if (!event || typeof event !== 'object') continue
    const type = event.type
    const d = event.data && typeof event.data === 'object' ? event.data : {}
    const time = Number.isFinite(Number(event.time)) ? Number(event.time) : 0

    const eventRoute = routeFromEvent(event)
    if (eventRoute) route = eventRoute

    if (type === 'llm/retry-started') {
      if (last && last.turn === d.turn && last.step === d.step) last = null
      continue
    }

    if (type === 'assistant/message' || type === 'assistant/attempt') {
      const turn = Number(d.turn)
      const step = Number(d.step)
      const kind = type === 'assistant/message' ? 'message' : 'attempt'
      if (type === 'assistant/message' && d.message && typeof d.message === 'object' && d.message.id) {
        finalMessageIds.set(turn, String(d.message.id))
      }
      const usage = normalizeUsage(usageFromEvent(event))
      const model = route.model || ''
      const provider = route.provider || ''
      requests.push({ time, turn, step, kind, model, provider, hasUsage: !!usage })
      if (!usage) {
        const rawUsage = usageFromEvent(event)
        if (rawUsage) warn('invalid-usage', event, 'Usage record did not pass DSH token-accounting validation')
        continue
      }
      if (usage.providerTotalTokens !== null && usage.providerTotalTokens !== usage.totalTokens) {
        warn('total-mismatch', event, `provider total ${usage.providerTotalTokens} differs from disjoint buckets ${usage.totalTokens}`)
      }
      const fingerprint = usageFingerprint(usage)
      if (last && last.turn === turn && last.step === step && last.fingerprint === fingerprint) {
        // Same sample settled twice (for example stream + message): count once.
        continue
      }
      const uid = `c-${event.seq}`
      if (last && last.turn === turn && last.step === step) {
        active.delete(last.uid)
      }
      const contribution = {
        uid, seq: event.seq, time, turn, step, kind, provider, model, usage,
      }
      active.set(uid, contribution)
      last = { uid, turn, step, fingerprint }
      continue
    }

    if (type === 'tool/call') {
      const name = d.name || (d.call && d.call.name) || d.toolName
      if (name === 'web_search') {
        searches.push({ time, kind: 'tool', turn: d.turn, step: d.step, model: route.model || '', provider: route.provider || '' })
      }
      continue
    }

    if (type === 'web/deepseek-search-llm-request') {
      searches.push({ time, kind: 'server', turn: d.turn, step: d.step, model: route.model || '', provider: route.provider || '' })
      continue
    }

    if (type === 'turn/end') {
      const reason = d.reason && typeof d.reason === 'object' ? d.reason : {}
      turnEnds.push({
        turn: Number(d.turn),
        time,
        seq: event.seq,
        kind: typeof reason.kind === 'string' ? reason.kind : 'unknown',
        messageId: finalMessageIds.get(Number(d.turn)) || null,
      })
    }
  }

  const contributions = [...active.values()].sort((a, b) => (a.seq || 0) - (b.seq || 0))
  const latestTime = contributions.reduce((mx, c) => Math.max(mx, c.time), 0)
  const latestRequest = requests.reduce((mx, r) => Math.max(mx, r.time), 0)
  return {
    id,
    title: titleFromEvents(allEvents) || '未命名会话',
    createdAt,
    cwd: typeof header.cwd === 'string' ? header.cwd : '',
    origin: header.origin || null,
    parentSession: header.parentSession || null,
    delegationDepth: Number.isFinite(header.delegationDepth) ? header.delegationDepth : 0,
    isSubagent: header.origin === 'subagent',
    inheritedEventCount: inherited,
    eventCount: events.length,
    contributions,
    requests,
    searches,
    turnEnds,
    warnings,
    latestTime: Math.max(latestTime, latestRequest, ...searches.map((s) => s.time), ...turnEnds.map((t) => t.time)),
  }
}

/** Helper used by both Host exports and tests. */
export function completedTurns(session) {
  return Array.isArray(session && session.turnEnds)
    ? session.turnEnds.filter((turn) => turn && turn.kind === 'completed')
    : []
}
