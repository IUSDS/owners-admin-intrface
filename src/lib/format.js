const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const usdPrecise = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

export function formatCurrency(value, { precise = false } = {}) {
  if (value == null || isNaN(value)) return '—'
  return (precise ? usdPrecise : usd).format(value)
}

// Parse a value into a Date, tolerating the backend's space-separated
// timestamps ("YYYY-MM-DD HH:MM:SS") which Safari won't parse without the "T".
function toDate(value) {
  if (value instanceof Date) return value
  const s = typeof value === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:/.test(value)
    ? value.replace(' ', 'T')
    : value
  return new Date(s)
}

/**
 * MySQL's zero date ("0000-00-00 00:00:00").
 *
 * It is not the same thing as an absent value: it means the server received
 * something it could not parse and stored the zero instead. The ledger returns
 * it on every admin-created row in the API doc, so the distinction is visible
 * to real users and the two cases need different words ("Not set" vs "—").
 */
export function isZeroDate(value) {
  return typeof value === 'string' && value.startsWith('0000-00-00')
}

export function formatDate(value) {
  if (!value) return '—'
  const d = toDate(value)
  if (isNaN(d)) return '—'
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

/** formatDate, but a zero date reads "Not set" rather than an em-dash. */
export function formatDateSafe(value) {
  if (isZeroDate(value)) return 'Not set'
  return formatDate(value)
}

/** formatDateTime, but a zero date reads "Not set" rather than an em-dash. */
export function formatDateTimeSafe(value) {
  if (isZeroDate(value)) return 'Not set'
  return formatDateTime(value)
}

export function formatDateTime(value) {
  if (!value) return '—'
  const d = toDate(value)
  if (isNaN(d)) return '—'
  return d.toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export function formatPercent(value) {
  if (value == null) return '—'
  return `${value}%`
}

export function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase()
}
