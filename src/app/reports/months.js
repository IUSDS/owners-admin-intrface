/**
 * "YYYY-MM" helpers for the monthly summary.
 *
 * The endpoint buckets by each booking's `start_at`, so a booking with
 * transposed dates lands in a month that has nothing to do with when it
 * happened — the API doc's sample returns a `2027-08` row for exactly that
 * reason. `suspectReason` is how the report says so out loud.
 */

/** "2026-08" → { year, month, label: "Aug", short: "Aug ’26" } */
export function parseMonth(key) {
  const [y, m] = String(key).split('-').map(Number)
  if (!y || !m) return { year: null, month: null, label: key, short: key }
  const d = new Date(y, m - 1, 1)
  const label = d.toLocaleDateString('en-US', { month: 'short' })
  return { year: y, month: m, label, short: `${label} ’${String(y).slice(2)}` }
}

/** Sortable integer for a "YYYY-MM" key; 0 when unparseable. */
export function monthOrder(key) {
  const { year, month } = parseMonth(key)
  return year == null ? 0 : year * 12 + month
}

/**
 * Ascending, because a trend that runs right-to-left reads as a decline when it
 * is a rise. The API returns descending.
 */
export function sortMonths(rows) {
  return [...rows].sort((a, b) => monthOrder(a.month) - monthOrder(b.month))
}

/** "2026-08" → { startDate: "2026-08-01", endDate: "2026-08-31" } */
export function monthRange(monthKey) {
  const { year, month } = parseMonth(monthKey)
  if (year == null) return null
  const last = new Date(year, month, 0).getDate()
  const pad = (n) => String(n).padStart(2, '0')
  return { startDate: `${year}-${pad(month)}-01`, endDate: `${year}-${pad(month)}-${pad(last)}` }
}

/**
 * Why this month looks wrong — or null when it doesn't.
 *
 * Two signals, and only where they can actually be proven:
 *   - a month **outside the selected range** is a provable inconsistency: the
 *     admin asked for July and the server returned something else;
 *   - with no range selected, a month **more than a year out** is worth checking
 *     rather than silently charting.
 *
 * A merely-future month is NOT suspect — scheduled bookings are normal.
 *
 * @param {string} monthKey
 * @param {{startDate?: string, endDate?: string}} range  either end may be empty
 */
export function suspectReason(monthKey, { startDate, endDate } = {}, now = new Date()) {
  const order = monthOrder(monthKey)
  if (!order) return null

  const boundOrder = (iso) => {
    if (!iso) return null
    const [y, m] = iso.split('-').map(Number)
    return y && m ? y * 12 + m : null
  }

  const start = boundOrder(startDate)
  if (start != null && order < start) {
    return 'Outside the selected period — the server returned a month before the range you asked for.'
  }

  const end = boundOrder(endDate)
  if (end != null && order > end) {
    return 'Outside the selected period — the server returned a month after the range you asked for.'
  }

  if (!startDate && !endDate) {
    const nowOrder = now.getFullYear() * 12 + (now.getMonth() + 1)
    if (order - nowOrder >= 12) {
      return 'More than a year in the future — usually a booking whose start and end dates are transposed.'
    }
  }

  return null
}
