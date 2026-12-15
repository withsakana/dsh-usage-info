/**
 * Beijing-time peak/valley rules.
 *
 * The defaults follow the installed dsh-whale-widget 0.4.2 rules: weekdays have
 * two peak windows, while weekends (from 2026-08-23) and Chinese statutory
 * holidays (from 2026-09-19) are valley days. Every instant is interpreted in
 * Asia/Shanghai (UTC+08:00, no DST).
 */

const HOUR = 3600 * 1000
const DAY = 24 * HOUR
export const BEIJING_OFFSET_MS = 8 * HOUR

export const DEFAULT_PEAK_WINDOWS = [[9, 12], [14, 18]]

export const DEFAULT_HOLIDAYS_2026 = [
  '2026-01-01', '2026-01-02', '2026-01-03',
  '2026-02-15', '2026-02-16', '2026-02-17', '2026-02-18', '2026-02-19',
  '2026-02-20', '2026-02-21', '2026-02-22', '2026-02-23',
  '2026-04-04', '2026-04-05', '2026-04-06',
  '2026-05-01', '2026-05-02', '2026-05-03', '2026-05-04', '2026-05-05',
  '2026-06-19', '2026-06-20', '2026-06-21',
  '2026-09-25', '2026-09-26', '2026-09-27',
  '2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05',
  '2026-10-06', '2026-10-07',
]

// Same effective boundaries as the installed whale plugin. They only matter
// for older history; all current records use the current rules.
export const WEEKEND_VALLEY_FROM_MS = Date.parse('2026-08-23T00:00:00+08:00')
export const HOLIDAY_VALLEY_FROM_MS = Date.parse('2026-09-19T00:00:00+08:00')

/** Plain UTC-shifted Beijing date parts. */
export function beijingParts(ms) {
  const d = new Date(Number(ms) + BEIJING_OFFSET_MS)
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekday: d.getUTCDay(), // 0 = Sunday
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
  }
}

/** YYYY-MM-DD in Asia/Shanghai. */
export function beijingDay(ms = Date.now()) {
  return new Date(Number(ms) + BEIJING_OFFSET_MS).toISOString().slice(0, 10)
}

/** Epoch ms of 00:00 Asia/Shanghai for a YYYY-MM-DD key. */
export function dayStartMs(day) {
  return Date.parse(String(day) + 'T00:00:00+08:00')
}

/** Add calendar days to a YYYY-MM-DD key. */
export function addDays(day, count) {
  return new Date(dayStartMs(day) + count * DAY).toISOString().slice(0, 10)
}

const holidaySetCache = new WeakMap()

function holidaySetFor(peak) {
  if (!peak || peak.holidayValley === false) return null
  const list = Array.isArray(peak.holidays) ? peak.holidays : []
  const signature = peak.holidayValley + '|' + list.join('|')
  const hit = holidaySetCache.get(peak)
  if (hit && hit.signature === signature) return hit.set
  const set = new Set(list)
  holidaySetCache.set(peak, { signature, set })
  return set
}

/**
 * Whether an instant is in a peak window under the supplied rules.
 * `peak.windows` is an array of [startHour, endHour] pairs in Beijing time.
 */
export function isPeakAt(ms, peak) {
  const value = Number(ms)
  if (!Number.isFinite(value)) return false
  if (!peak) return false
  const p = beijingParts(value)
  const day = `${String(p.year).padStart(4, '0')}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`

  if (peak.weekendValley !== false && value >= WEEKEND_VALLEY_FROM_MS && (p.weekday === 0 || p.weekday === 6)) {
    return false
  }
  if (peak.holidayValley !== false && value >= HOLIDAY_VALLEY_FROM_MS) {
    const holidays = holidaySetFor(peak)
    if (holidays && holidays.has(day)) return false
  }

  const msOfDay = ((p.hour * 60 + p.minute) * 60 + p.second) * 1000 + new Date(value + BEIJING_OFFSET_MS).getUTCMilliseconds()
  const windows = Array.isArray(peak.windows) ? peak.windows : DEFAULT_PEAK_WINDOWS
  for (const pair of windows) {
    if (!Array.isArray(pair) || pair.length < 2) continue
    const start = Number(pair[0]) * HOUR
    const end = Number(pair[1]) * HOUR
    if (Number.isFinite(start) && Number.isFinite(end) && msOfDay >= start && msOfDay < end) return true
  }
  return false
}

/** Why today is (or is not) a valley day; used for the day-band visual. */
export function dayKindAt(ms, peak) {
  const value = Number(ms)
  const p = beijingParts(value)
  if (!peak) return 'weekday'
  if (peak.weekendValley !== false && value >= WEEKEND_VALLEY_FROM_MS && (p.weekday === 0 || p.weekday === 6)) return 'weekend'
  if (peak.holidayValley !== false && value >= HOLIDAY_VALLEY_FROM_MS) {
    const holidays = holidaySetFor(peak)
    const day = `${String(p.year).padStart(4, '0')}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`
    if (holidays && holidays.has(day)) return 'holiday'
  }
  return 'weekday'
}

/** First instant strictly after `ms` at which isPeakAt changes. */
export function nextPeakChangeAt(ms, peak) {
  const current = isPeakAt(ms, peak)
  const firstDay = beijingDay(ms)
  const windows = Array.isArray(peak && peak.windows) ? peak.windows : DEFAULT_PEAK_WINDOWS
  const edges = new Set([0])
  for (const pair of windows) {
    if (!Array.isArray(pair) || pair.length < 2) continue
    edges.add(Number(pair[0]))
    edges.add(Number(pair[1]))
  }
  const sortedEdges = [...edges].filter((n) => Number.isFinite(n) && n >= 0 && n <= 24).sort((a, b) => a - b)
  const base = dayStartMs(firstDay)
  for (let d = 0; d <= 370; d++) {
    const dayBase = base + d * DAY
    for (const hour of sortedEdges) {
      const candidate = dayBase + hour * HOUR
      if (candidate <= ms) continue
      if (isPeakAt(candidate, peak) !== current) return candidate
    }
  }
  return null
}

/**
 * State used by cards and the page. The client keeps its own clock and only
 * derives the countdown from `nextChangeAt`.
 */
export function getPeakInfo(now = Date.now(), peak) {
  const isPeak = isPeakAt(now, peak)
  const nextChangeAt = nextPeakChangeAt(now, peak)
  const windows = Array.isArray(peak && peak.windows) ? peak.windows : DEFAULT_PEAK_WINDOWS
  return {
    isPeak,
    nextIsPeak: nextChangeAt === null ? null : !isPeak,
    nextChangeAt,
    dayKind: dayKindAt(now, peak),
    windows: windows.map((x) => [Number(x[0]), Number(x[1])]),
  }
}
