import { isPeakAt } from './peak.mjs'

/** Avoid binary floating point noise while keeping enough precision for token pricing. */
export function roundPrecise(value) {
  if (!Number.isFinite(value)) return 0
  return Math.round((value + Number.EPSILON) * 1e8) / 1e8
}

/** Round an amount that is going to be shown or stored in an export, in CNY. */
export function roundMoney(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  const rounded = Math.round((n + Math.sign(n) * Number.EPSILON) * 100) / 100
  return Object.is(rounded, -0) ? 0 : rounded
}

/** Build a normalized lookup key that is exact (not substring) and case-insensitive. */
function priceKey(value) {
  return String(value == null ? '' : value).trim().toLowerCase()
}

export function findPriceEntry(model, prices) {
  const key = priceKey(model)
  if (!key || !Array.isArray(prices)) return null
  for (const row of prices) {
    if (!row || typeof row !== 'object') continue
    if (priceKey(row.model) === key) return row
    if (Array.isArray(row.aliases) && row.aliases.some((alias) => priceKey(alias) === key)) return row
  }
  return null
}

const RATE_KEYS = ['input', 'cacheRead', 'cacheWrite', 'output', 'reasoning']

function validRateSet(rates) {
  if (!rates || typeof rates !== 'object') return null
  for (const key of RATE_KEYS) {
    const value = Number(rates[key])
    if (!Number.isFinite(value) || value < 0) return null
  }
  return rates
}

/**
 * Price one canonical TokenUsage sample.
 *
 * Canonical buckets are DISJOINT on the input side:
 *   inputTokens (cache misses) + cacheReadTokens + cacheWriteTokens
 * and reasoningTokens is a subset of outputTokens. We split output into its
 * non-reasoning and reasoning parts only once when a separate reasoning rate
 * exists. There is deliberately no fallback price for an unknown model.
 */
export function priceUsage(usage, model, timeMs, prices, peakSettings) {
  const entry = findPriceEntry(model, prices)
  if (!entry) return { status: 'unpriced', amount: null, reason: 'unconfigured-model' }
  const peak = isPeakAt(timeMs, peakSettings)
  const rates = validRateSet(peak ? entry.peak : entry.offPeak)
  if (!rates) return { status: 'unpriced', amount: null, reason: 'invalid-price' }
  if (!usage || typeof usage !== 'object') return { status: 'unpriced', amount: null, reason: 'invalid-usage' }

  const input = Number(usage.inputTokens)
  const cacheRead = Number(usage.cacheReadTokens)
  const cacheWrite = Number(usage.cacheWriteTokens)
  const output = Number(usage.outputTokens)
  const reasoning = Number(usage.reasoningTokens)
  if (![input, cacheRead, cacheWrite, output, reasoning].every((n) => Number.isFinite(n) && n >= 0)) {
    return { status: 'unpriced', amount: null, reason: 'invalid-usage' }
  }
  if (reasoning > output) return { status: 'unpriced', amount: null, reason: 'invalid-usage' }

  const raw = (
    input * Number(rates.input)
    + cacheRead * Number(rates.cacheRead)
    + cacheWrite * Number(rates.cacheWrite)
    + (output - reasoning) * Number(rates.output)
    + reasoning * Number(rates.reasoning)
  ) / 1e6
  return {
    status: 'ok',
    amount: roundPrecise(raw),
    peak,
    model: entry.model,
  }
}

/** Sum precise contribution costs; null stands for an unconfigured price. */
export function summarizeCosts(values) {
  let cost = 0
  let priced = 0
  let unpriced = 0
  for (const value of values) {
    if (value && value.costStatus === 'ok' && typeof value.costCny === 'number' && Number.isFinite(value.costCny)) {
      cost += value.costCny
      priced++
    } else {
      unpriced++
    }
  }
  return {
    cost: priced > 0 ? roundPrecise(cost) : null,
    priced,
    unpriced,
    status: unpriced === 0 ? (priced > 0 ? 'ok' : 'empty') : (priced > 0 ? 'partial' : 'unpriced'),
  }
}
