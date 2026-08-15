/**
 * Predicates for source data that cannot be right.
 *
 * Kept separate from the chip that renders them so the reports can also *count*
 * bad rows (for a tile hint, a footnote, an export column) without importing a
 * component.
 *
 * These are not hypothetical. The API doc's own sample contains booking
 * 87999209161342307, whose `start_at` (2027-08-29) is 363 days AFTER its
 * `end_at` (2026-08-31), giving `hours: "-8726.00"` — while being marked
 * `completed` with every money field at "0". Both faults propagate: the monthly
 * summary buckets by `start_at`, so that one booking also creates a `2027-08`
 * row two years out.
 */

/** Duration that runs backwards — the booking's dates are transposed or wrong. */
export function isNegativeDuration(row) {
  return row?.hours != null && row.hours < 0
}

/**
 * A booking the business considers finished that carries no money at all.
 * The API doc calls this case out in its own prose for the booking-revenue report.
 */
export function hasNoFinance(row) {
  if (!row) return false
  const settled = ['completed', 'confirmed'].includes(String(row.bookingStatus).toLowerCase())
  return settled && !row.netRevenue && !row.ownerNet && !row.baseRate
}

/** True when a row carries any signal worth showing a chip for. */
export function hasDataQualityIssue(row) {
  return isNegativeDuration(row) || hasNoFinance(row) || Boolean(row?.requiresAdminFlag)
}
