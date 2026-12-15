import { DEFAULT_HOLIDAYS_2026, DEFAULT_PEAK_WINDOWS } from './peak.mjs'

export const PRICE_SOURCE_URL = 'https://api-docs.deepseek.com/zh-cn/quick_start/pricing'
export const PRICE_READ_DATE = '2026-12-15'
export const AUDIO_CHOICES = ['cost-default', 'task-end-a', 'minecraft-exp-orb']

const RATE_KEYS = ['input', 'cacheRead', 'cacheWrite', 'output', 'reasoning']

function defaultModelPrices() {
  const meta = {
    currency: 'CNY',
    unit: 'per_million_tokens',
    source: 'DeepSeek 官方模型与价格',
    sourceUrl: PRICE_SOURCE_URL,
    readAt: PRICE_READ_DATE,
    note: '缓存写入未单独计费，按 0；reasoning 是 output 的子集，默认按 output 同价。',
  }
  return [
    {
      model: 'deepseek-flash',
      aliases: ['deepseek-v4-flash', 'deepseek-v4-flash-vision-exp'],
      offPeak: { input: 1, cacheRead: 0.02, cacheWrite: 0, output: 4, reasoning: 4 },
      peak: { input: 2, cacheRead: 0.04, cacheWrite: 0, output: 8, reasoning: 8 },
      ...meta,
    },
    {
      model: 'deepseek-v4-pro',
      aliases: ['deepseek-v4-pro'],
      offPeak: { input: 4.5, cacheRead: 0.15, cacheWrite: 0, output: 13.5, reasoning: 13.5 },
      peak: { input: 9, cacheRead: 0.3, cacheWrite: 0, output: 27, reasoning: 27 },
      ...meta,
    },
  ]
}

export function defaultSettings() {
  return {
    version: 1,
    budgetCny: null,
    prices: defaultModelPrices(),
    peak: {
      windows: DEFAULT_PEAK_WINDOWS.map((pair) => pair.slice()),
      weekendValley: true,
      holidayValley: true,
      holidays: DEFAULT_HOLIDAYS_2026.slice(),
      reminder: true,
    },
    sound: {
      enabled: true,
      volume: 0.7,
      choice: 'cost-default',
      dedupeWithWhale: true,
      allowWithWhale: false,
    },
    ui: {
      showBalanceCard: true,
      showTurnCost: true,
    },
  }
}

function bad(message) {
  const error = new Error(message)
  error.code = 'USAGE_INFO_INVALID_SETTINGS'
  return error
}

function asBool(value, fallback) {
  return typeof value === 'boolean' ? value : fallback
}

function nonNegative(value, label) {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n) || n < 0 || n > 1e9) throw bad(label)
  return n
}

function rateSet(value, fallback, label) {
  if (value === undefined || value === null) return { ...fallback }
  if (typeof value !== 'object' || Array.isArray(value)) throw bad(label)
  const output = value.output === undefined ? fallback.output : nonNegative(value.output, `${label}.output`)
  const result = {
    input: value.input === undefined ? 0 : nonNegative(value.input, `${label}.input`),
    cacheRead: value.cacheRead === undefined ? 0 : nonNegative(value.cacheRead, `${label}.cacheRead`),
    cacheWrite: value.cacheWrite === undefined ? 0 : nonNegative(value.cacheWrite, `${label}.cacheWrite`),
    output,
    reasoning: value.reasoning === undefined ? output : nonNegative(value.reasoning, `${label}.reasoning`),
  }
  return result
}

function normalizePrices(value) {
  if (value === undefined) return defaultModelPrices()
  if (!Array.isArray(value) || value.length > 100) throw bad('prices')
  const seen = new Set()
  return value.map((row, index) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw bad(`prices[${index}]`)
    const model = String(row.model || '').trim().slice(0, 200)
    if (!model) throw bad(`prices[${index}].model`)
    const key = model.toLowerCase()
    if (seen.has(key)) throw bad('duplicate model price')
    seen.add(key)
    const base = { offPeak: { input: 0, cacheRead: 0, cacheWrite: 0, output: 0, reasoning: 0 }, peak: { input: 0, cacheRead: 0, cacheWrite: 0, output: 0, reasoning: 0 } }
    const aliases = Array.isArray(row.aliases)
      ? [...new Set(row.aliases.map((x) => String(x || '').trim()).filter(Boolean))].slice(0, 30)
      : []
    const result = {
      model,
      aliases,
      offPeak: rateSet(row.offPeak, base.offPeak, `prices[${index}].offPeak`),
      peak: rateSet(row.peak, base.peak, `prices[${index}].peak`),
      currency: 'CNY',
      unit: 'per_million_tokens',
      source: String(row.source || '').slice(0, 200),
      sourceUrl: String(row.sourceUrl || '').slice(0, 500),
      readAt: String(row.readAt || '').slice(0, 40),
      note: String(row.note || '').slice(0, 500),
    }
    return result
  })
}

function normalizePeak(value) {
  const base = defaultSettings().peak
  if (value === undefined) return base
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw bad('peak')
  let windows = base.windows
  if (value.windows !== undefined) {
    if (!Array.isArray(value.windows) || value.windows.length > 8) throw bad('peak.windows')
    windows = value.windows.map((pair, index) => {
      if (!Array.isArray(pair) || pair.length < 2) throw bad(`peak.windows[${index}]`)
      const start = Number(pair[0])
      const end = Number(pair[1])
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end > 24 || start >= end) throw bad(`peak.windows[${index}]`)
      return [start, end]
    }).sort((a, b) => a[0] - b[0])
  }
  let holidays = base.holidays
  if (value.holidays !== undefined) {
    if (!Array.isArray(value.holidays) || value.holidays.length > 1200) throw bad('peak.holidays')
    holidays = [...new Set(value.holidays.map((x) => {
      const day = String(x || '').trim()
      const parsed = Date.parse(`${day}T00:00:00Z`)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(parsed) || new Date(parsed).toISOString().slice(0, 10) !== day) {
        throw bad('peak.holidays')
      }
      return day
    }))].sort()
  }
  return {
    windows,
    weekendValley: asBool(value.weekendValley, base.weekendValley),
    holidayValley: asBool(value.holidayValley, base.holidayValley),
    holidays,
    reminder: asBool(value.reminder, base.reminder),
  }
}

function normalizeSound(value) {
  const base = defaultSettings().sound
  if (value === undefined) return base
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw bad('sound')
  const volumeRaw = value.volume === undefined ? base.volume : Number(value.volume)
  if (!Number.isFinite(volumeRaw) || volumeRaw < 0 || volumeRaw > 1) throw bad('sound.volume')
  const choice = value.choice === undefined ? base.choice : String(value.choice)
  if (!AUDIO_CHOICES.includes(choice)) throw bad('sound.choice')
  return {
    enabled: asBool(value.enabled, base.enabled),
    volume: Math.round(volumeRaw * 100) / 100,
    choice,
    dedupeWithWhale: asBool(value.dedupeWithWhale, base.dedupeWithWhale),
    allowWithWhale: asBool(value.allowWithWhale, base.allowWithWhale),
  }
}

function normalizeUi(value) {
  const base = defaultSettings().ui
  if (value === undefined) return base
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw bad('ui')
  return {
    showBalanceCard: asBool(value.showBalanceCard, base.showBalanceCard),
    showTurnCost: asBool(value.showTurnCost, base.showTurnCost),
  }
}

/**
 * Validate and produce the complete settings object used by Host and Client.
 * Any invalid user-editable value throws with code USAGE_INFO_INVALID_SETTINGS.
 */
export function normalizeSettings(input) {
  const value = input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  const base = defaultSettings()
  let budgetCny = base.budgetCny
  if (value.budgetCny !== undefined) {
    if (value.budgetCny === null || value.budgetCny === '') budgetCny = null
    else {
      const n = Number(value.budgetCny)
      if (!Number.isFinite(n) || n < 0 || n > 1e12) throw bad('budgetCny')
      budgetCny = n > 0 ? Math.round(n * 1e8) / 1e8 : null
    }
  }
  return {
    version: 1,
    budgetCny,
    prices: normalizePrices(value.prices),
    peak: normalizePeak(value.peak),
    sound: normalizeSound(value.sound),
    ui: normalizeUi(value.ui),
  }
}

export const RATE_FIELDS = RATE_KEYS
