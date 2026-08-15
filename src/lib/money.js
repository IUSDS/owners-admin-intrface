/**
 * Money & numeric helpers for the finance module.
 *
 * The backend sends money as strings ("421.6160", "10.00"), as numbers
 * (price_per_gallon: 12), and occasionally as null/"". Every numeric read in the
 * app goes through toNumber() so that coercion lives in exactly one place.
 *
 * Formatting always happens at the render boundary — never round an intermediate
 * value, or the displayed breakdown stops adding up.
 */

const money2 = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const points = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

/** Parse "0.00" | 3990 | null | "" into a Number, or null when not numeric. */
export function toNumber(v) {
  if (v === '' || v == null) return null
  const n = Number(v)
  return Number.isNaN(n) ? null : n
}

/** Like toNumber but never null — used where the engine treats absent as zero. */
export function toNumberOr(v, fallback = 0) {
  const n = toNumber(v)
  return n == null ? fallback : n
}

/** Always-2dp currency. Finance never shows rounded-to-dollar figures. */
export function formatMoney(v, { dash = false } = {}) {
  const n = toNumber(v)
  if (n == null) return dash ? '—' : money2.format(0)
  return money2.format(n)
}

/**
 * Format a signed delta with an explicit sign, e.g. "+$3.00" / "−$45.00".
 * Uses a real minus sign (U+2212) so it aligns with tabular figures.
 */
export function formatMoneyDelta(v) {
  const n = toNumberOr(v, 0)
  if (n === 0) return formatMoney(0)
  return `${n > 0 ? '+' : '−'}${money2.format(Math.abs(n))}`
}

/** Percent as stored on a rule: 10 → "10%". Trims trailing zeros (7.50 → 7.5%). */
export function formatPercentValue(v) {
  const n = toNumber(v)
  if (n == null) return '—'
  return `${trimZeros(n)}%`
}

/** Percentage change between two numbers, e.g. "▲25%". Null when undefined. */
export function formatPercentChange(from, to) {
  const a = toNumber(from)
  const b = toNumber(to)
  if (a == null || b == null || a === 0) return null
  const pct = ((b - a) / a) * 100
  if (pct === 0) return null
  return `${pct > 0 ? '▲' : '▼'}${trimZeros(Math.abs(Math.round(pct * 10) / 10))}%`
}

/** KYC points: 399 → "399". */
export function formatPoints(v) {
  const n = toNumber(v)
  if (n == null) return '—'
  return points.format(n)
}

/**
 * Format a rule value according to its rule_type.
 * 'percentage' → "10%", 'fixed' → "$500.00", anything else → raw.
 */
export function formatRuleValue(value, type) {
  if (type === 'percentage') return formatPercentValue(value)
  if (type === 'fixed') return formatMoney(value)
  const n = toNumber(value)
  return n == null ? String(value ?? '—') : trimZeros(n)
}

/**
 * Parse user input into a decimal Number. Tolerates "$1,200.50", " 12 % ", "".
 * Returns null when the text isn't a usable number.
 */
export function parseDecimal(text) {
  if (text == null) return null
  const cleaned = String(text).replace(/[$,\s%]/g, '')
  if (cleaned === '' || cleaned === '-' || cleaned === '.') return null
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : null
}

/** 7.50 → "7.5", 10 → "10". Keeps rule values readable without trailing noise. */
function trimZeros(n) {
  return String(Number(n))
}

/** The backend sends is_active as 1|0; the write endpoints want true|false. */
export function toBool(v) {
  return v === true || v === 1 || v === '1' || v === 'true'
}

/**
 * Shared validation for a numeric form field.
 * Returns an error string, or '' when the value is acceptable.
 */
export function validateNumber(text, { required = true, min, max, label = 'Value' } = {}) {
  const n = parseDecimal(text)
  if (n == null) return required ? `${label} is required.` : ''
  if (min != null && n < min) return `${label} cannot be below ${min}.`
  if (max != null && n > max) return `${label} cannot be above ${max}.`
  return ''
}
