import test from 'node:test'
import assert from 'node:assert/strict'

import { normalizeUsage, foldSession } from '../lib/usage.mjs'
import { priceUsage, findPriceEntry, roundMoney, summarizeCosts } from '../lib/pricing.mjs'
import { getPeakInfo, isPeakAt, nextPeakChangeAt, dayStartMs } from '../lib/peak.mjs'
import { defaultSettings, normalizeSettings } from '../lib/settings.mjs'

const offPeakTime = Date.parse('2026-12-15T20:00:00+08:00')
const peakTime = Date.parse('2026-12-15T10:00:00+08:00')
const usage = {
  inputTokens: 1_000_000,
  cacheReadTokens: 2_000_000,
  cacheWriteTokens: 500_000,
  outputTokens: 800_000,
  reasoningTokens: 300_000,
  totalTokens: 4_300_000,
}

function event(seq, type, data, time = 1_800_000_000_000 + seq) {
  return { seq, type, time, data }
}

function usageAttempt(seq, turn, step, u, model = 'deepseek-flash') {
  return event(seq, 'assistant/attempt', {
    turn, step,
    stream: [{ type: 'chunk', time: 1, chunk: { type: 'usage', usage: u } }],
  })
}

test('normalizeUsage keeps disjoint input buckets and reasoning as output subset', () => {
  const parsed = normalizeUsage(usage)
  assert.ok(parsed)
  assert.equal(parsed.totalTokens, 4_300_000)
  assert.equal(parsed.reasoningReported, true)
  assert.equal(normalizeUsage({ inputTokens: 1, outputTokens: 1, reasoningTokens: 2 }), null)
  assert.equal(normalizeUsage({ inputTokens: -1, outputTokens: 1 }), null)
})

test('priceUsage splits output once and applies peak/off-peak rates', () => {
  const settings = defaultSettings()
  const off = priceUsage(usage, 'deepseek-flash', offPeakTime, settings.prices, settings.peak)
  const peak = priceUsage(usage, 'deepseek-flash', peakTime, settings.prices, settings.peak)
  assert.equal(off.status, 'ok')
  assert.equal(off.amount, 4.24)
  assert.equal(peak.status, 'ok')
  assert.equal(peak.amount, 8.48)
  assert.equal(roundMoney(off.amount), 4.24)
})

test('unknown models and unconfigured price rows are not treated as zero', () => {
  const settings = defaultSettings()
  const missing = priceUsage(usage, 'never-seen-model', offPeakTime, settings.prices, settings.peak)
  assert.equal(missing.status, 'unpriced')
  assert.equal(missing.amount, null)
  assert.equal(findPriceEntry('deepseek-flash', settings.prices).model, 'deepseek-flash')
  assert.equal(findPriceEntry('deepseek-v4-flash', settings.prices).model, 'deepseek-flash')
})

test('a copied sample in one step replaces rather than double counts; retry starts new billing', () => {
  const first = { inputTokens: 100, cacheReadTokens: 10, cacheWriteTokens: 0, outputTokens: 20, totalTokens: 130 }
  const second = { inputTokens: 100, cacheReadTokens: 10, cacheWriteTokens: 0, outputTokens: 25, totalTokens: 135 }
  const snapshot = {
    session: { id: 's1', createdAt: 1, cwd: 'D:/test' },
    inheritedEventCount: 0,
    events: [
      event(1, 'request/header', { header: { config: { provider: 'p', model: 'deepseek-flash' } } }),
      usageAttempt(2, 1, 1, first),
      event(3, 'assistant/message', { turn: 1, step: 1, message: { source: { provider: 'p', model: 'deepseek-flash' } }, usage: first }),
      event(4, 'llm/retry-started', { turn: 1, step: 1, retry: 1 }),
      event(5, 'assistant/message', { turn: 1, step: 1, message: { source: { provider: 'p', model: 'deepseek-flash' } }, usage: second }),
      event(6, 'step/end', { turn: 1, step: 1 }),
      event(7, 'turn/end', { turn: 1, reason: { kind: 'completed' } }),
      event(8, 'assistant/message', { turn: 2, step: 1, message: { source: { provider: 'p', model: 'deepseek-flash' } }, usage: first }),
      event(9, 'turn/end', { turn: 2, reason: { kind: 'completed' } }),
    ],
  }
  const folded = foldSession(snapshot)
  assert.equal(folded.contributions.length, 3)
  assert.deepEqual(folded.contributions.map((c) => c.usage.outputTokens), [20, 25, 20])
  assert.equal(folded.requests.length, 4)
  assert.equal(folded.turnEnds.length, 2)
})

test('each turn end keeps the final assistant message id for action-row lookup', () => {
  const withId = (id, turn, usage = null) => ({
    turn, step: 1,
    message: { id, source: { provider: 'p', model: 'deepseek-flash' } },
    ...(usage ? { usage } : {}),
  })
  const folded = foldSession({
    session: { id: 'message-map', createdAt: 1, cwd: 'D:/test' },
    events: [
      event(1, 'assistant/message', withId('message-1-earlier', 1, usage)),
      event(2, 'assistant/message', withId('message-1-final', 1, usage)),
      event(3, 'turn/end', { turn: 1, reason: { kind: 'completed' } }),
      event(4, 'assistant/message', withId('message-2-final', 2, usage)),
      event(5, 'turn/end', { turn: 2, reason: { kind: 'completed' } }),
    ],
  })
  assert.deepEqual(folded.turnEnds.map((turn) => turn.messageId), ['message-1-final', 'message-2-final'])
})

test('fork-inherited events are excluded from usage, requests and searches', () => {
  const inherited = [
    usageAttempt(1, 1, 1, usage),
    event(2, 'tool/call', { name: 'web_search', turn: 1, step: 1 }),
  ]
  const own = [
    event(3, 'tool/call', { name: 'web_search', turn: 2, step: 1 }),
    usageAttempt(4, 2, 1, usage),
    event(5, 'turn/end', { turn: 2, reason: { kind: 'completed' } }),
  ]
  const folded = foldSession({ session: { id: 'fork', createdAt: 1 }, inheritedEventCount: 2, events: [...inherited, ...own] })
  assert.equal(folded.contributions.length, 1)
  assert.equal(folded.requests.length, 1)
  assert.equal(folded.searches.length, 1)
  assert.equal(folded.turnEnds.length, 1)
})

test('peak boundaries, holidays, weekend and countdown use Asia/Shanghai', () => {
  const settings = defaultSettings()
  const at = (hour, minute = 0) => dayStartMs('2026-12-15') + hour * 3600000 + minute * 60000
  assert.equal(isPeakAt(at(8, 59), settings.peak), false)
  assert.equal(isPeakAt(at(9), settings.peak), true)
  assert.equal(isPeakAt(at(12), settings.peak), false)
  assert.equal(isPeakAt(at(14), settings.peak), true)
  assert.equal(isPeakAt(at(18), settings.peak), false)
  assert.equal(isPeakAt(dayStartMs('2026-12-19') + 10 * 3600000, settings.peak), false)
  assert.equal(isPeakAt(dayStartMs('2026-10-01') + 10 * 3600000, settings.peak), false)
  assert.equal(nextPeakChangeAt(at(11, 30), settings.peak), at(12))
  assert.equal(nextPeakChangeAt(at(18, 30), settings.peak), dayStartMs('2026-12-16') + 9 * 3600000)
  const info = getPeakInfo(at(11, 30), settings.peak)
  assert.equal(info.isPeak, true)
  assert.equal(info.nextIsPeak, false)
  assert.equal(info.nextChangeAt, at(12))
})

test('settings normalize rejects invalid values and allows explicit zero rates', () => {
  assert.throws(() => normalizeSettings({ budgetCny: -1 }), /budgetCny/)
  assert.throws(() => normalizeSettings({ sound: { choice: 'missing' } }), /sound.choice/)
  assert.throws(() => normalizeSettings({ peak: { windows: [[12, 9]] } }), /peak.windows/)
  const s = defaultSettings()
  s.prices = [{ model: 'free-model', offPeak: { input: 0, cacheRead: 0, cacheWrite: 0, output: 0, reasoning: 0 }, peak: { input: 0, cacheRead: 0, cacheWrite: 0, output: 0, reasoning: 0 } }]
  const normalized = normalizeSettings(s)
  assert.equal(normalized.prices[0].offPeak.output, 0)
  const result = priceUsage({ inputTokens: 100, outputTokens: 20, cacheReadTokens: 0, cacheWriteTokens: 0, reasoningTokens: 0 }, 'free-model', offPeakTime, normalized.prices, normalized.peak)
  assert.equal(result.status, 'ok')
  assert.equal(result.amount, 0)
})

test('cost summary distinguishes empty, unpriced and partial', () => {
  assert.equal(summarizeCosts([]).status, 'empty')
  assert.equal(summarizeCosts([{ costStatus: 'unpriced', costCny: null }]).status, 'unpriced')
  const result = summarizeCosts([{ costStatus: 'ok', costCny: 0.1 }, { costStatus: 'unpriced', costCny: null }])
  assert.equal(result.status, 'partial')
  assert.equal(result.cost, 0.1)
  assert.equal(result.unpriced, 1)
})
