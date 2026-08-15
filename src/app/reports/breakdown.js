/**
 * The per-booking payout waterfall.
 *
 * ## Why this exists at all, given the rule against deriving money
 *
 * The house rule from the Finance module stands: **display the server's figures;
 * never recompute them client-side as truth.** This module does not break it.
 * It builds the *line items* the server already sent, anchors each subtotal to
 * the server's own value, and computes the running total alongside purely to
 * ask one question — do they agree?
 *
 * That question is worth asking here because the identity is confirmed and,
 * unusually, reproduces the report payload exactly. For the API doc's booking
 * TEST-RALLY-001:
 *
 *     net_revenue = 2140.00 − 321.00                                   = 1819.00 ✅
 *     owner_gross = 1819.00 − 181.90 − 500 − 20.00                     = 1117.10 ✅
 *     owner_net   = 1117.10 − 363.80 + 100 + 400                       = 1253.30 ✅
 *
 * So a disagreement is not a rounding artefact — it is a stale snapshot, a
 * mis-signed ledger total, or corrupt input. Surfacing it is the feature.
 *
 * ## Signs
 *
 * `marina_commons_charge` and `fuel_cost` are **reimbursements to the owner** and
 * carry a `+`. Two earlier readings of the formula treated them as deductions;
 * both were wrong, and both happened to fit exactly one sample. Rendering them
 * as costs understates every payout that has them.
 *
 * `ledger_total`'s direction is genuinely unknown — it is "0" in every documented
 * sample (plan Q62) — so it is emitted with `sign: 0`, excluded from the check,
 * and rendered as "±" rather than being guessed at.
 *
 * Reference: OwnersApp.doc/report_module_plan.md §4.4 · finance identity confirmed 2026-07-27
 */

/** Below this, a difference is float noise from 4dp money, not a real gap. */
const EPSILON = 0.005

/**
 * @param {object} row  a mapped booking report row
 * @returns {{lines: object[], mismatch: null | {expected, actual, delta, at}}}
 */
export function buildBreakdown(row) {
  if (!row) return { lines: [], mismatch: null }

  const n = (v) => (v == null ? 0 : v)

  const lines = [
    // `opening` renders without a sign marker: the base rate is where the money
    // starts, not an adjustment applied to something earlier.
    { key: 'baseRate', label: 'Base rate', value: row.baseRate, sign: 1, opening: true },
    { key: 'discountAmount', label: 'Discount', value: row.discountAmount, sign: -1 },
    {
      key: 'netRevenue',
      label: 'Net revenue',
      value: row.netRevenue,
      subtotal: true,
      note: 'Server figure',
    },

    { key: 'processingFee', label: 'Processing fee', value: row.processingFee, sign: -1 },
    { key: 'staffCost', label: 'Staff cost', value: row.staffCost, sign: -1 },
    { key: 'incidentals', label: 'Incidentals', value: row.incidentals, sign: -1 },
    {
      key: 'ownerGross',
      label: 'Owner gross',
      value: row.ownerGross,
      subtotal: true,
      note: 'Revenue after direct costs — server figure',
    },

    {
      key: 'kokomoShare',
      label: `Kokomo share${row.bookingSource ? ` (${row.bookingSource})` : ''}`,
      value: row.kokomoShare,
      sign: -1,
    },
    // `reimbursement` — not merely "positive". It is what the green highlight
    // in the drawer means, and it is the fact two earlier readings of this
    // formula got wrong. The base rate is also positive and is not one.
    {
      key: 'marinaCommonsCharge',
      label: 'Marina commons',
      value: row.marinaCommonsCharge,
      sign: 1,
      reimbursement: true,
      note: 'Reimbursed to the owner',
    },
    {
      key: 'fuelCost',
      label: 'Fuel',
      value: row.fuelCost,
      sign: 1,
      reimbursement: true,
      note:
        row.fuelGallons != null
          ? `Reimbursed to the owner · ${row.fuelGallons} gal`
          : 'Reimbursed to the owner',
    },
    {
      key: 'ledgerTotal',
      label: 'Ledger total',
      value: row.ledgerTotal,
      // Direction unconfirmed (plan Q62) — rendered "±", excluded from the check.
      sign: 0,
      note: 'Direction not yet confirmed by the backend',
    },
    {
      key: 'ownerNet',
      label: 'Owner net',
      value: row.ownerNet,
      subtotal: true,
      total: true,
      note: 'Amount owed to owner — server figure',
    },
  ]

  // Running total, anchored at each subtotal to the server's own value so a
  // discrepancy is attributed to the stage it actually appeared in.
  let running = 0
  let mismatch = null

  for (const line of lines) {
    if (line.subtotal) {
      const expected = round(running)
      const actual = line.value == null ? null : round(line.value)
      line.expected = expected
      if (actual != null && Math.abs(expected - actual) > EPSILON && !mismatch) {
        mismatch = { at: line.label, expected, actual, delta: round(actual - expected) }
      }
      // Re-anchor: later stages are checked against the server, not against our
      // own drift, so one bad field doesn't cascade into three false alarms.
      running = actual ?? expected
    } else {
      running += n(line.value) * line.sign
    }
  }

  return { lines, mismatch }
}

function round(v) {
  return Math.round(v * 10000) / 10000
}
