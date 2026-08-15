/**
 * Client-side illustration of the payout calculation.
 *
 * Authoritative formula, confirmed by the backend team (plan Q4) and verified
 * against every documented snapshot:
 *
 *   net_base_rate       = base_rate − discount_amount
 *   owner_gross         = net_base_rate − processing_fee − staff_cost − incidentals
 *   total_owed_to_owner = owner_gross − kokomo_share
 *                                     + marina_commons_charge
 *                                     + fuel_cost
 *                                     − total_expenses
 *
 * Note the SIGNS: marina and fuel are **reimbursements to the owner**, not
 * deductions. `owner_gross` is an intermediate subtotal ("revenue after direct
 * costs"), and `owner_net` / `total_owed_to_owner` / `owner_owed_amount` are all
 * aliases for the final "Amount owed to owner".
 *
 * Deliberately incomplete: fuel depends on the booking's gallons and ledger
 * expenses are per-booking, so both are excluded. This exists ONLY to give a
 * rule change a visible consequence before it is saved — never to display or
 * validate a real payout. The server is the source of truth.
 */

/** Active value for a rule key, or null when missing or inactive. */
function activeValue(rules, key) {
  const r = rules.find((x) => x.key === key)
  return r && r.isActive ? r.value : null
}

export function simulate(rules, baseRate) {
  const base = baseRate || 0
  const discountPct = activeValue(rules, 'discount.default_percentage')
  const processingPct = activeValue(rules, 'processing_fee.percentage')
  const kokomoPct = activeValue(rules, 'revenue_share.kokomo_percentage')
  const staff = activeValue(rules, 'staff.default_amount')
  const marina = activeValue(rules, 'marina.commons_charge')
  const incidentals = activeValue(rules, 'incidentals.default_amount')

  const discount = base * ((discountPct ?? 0) / 100)
  const net = base - discount

  // Direct costs → intermediate subtotal.
  const processing = net * ((processingPct ?? 0) / 100)
  const ownerGross = net - processing - (staff ?? 0) - (incidentals ?? 0)

  // Share, then reimbursements. Fuel and ledger expenses are unknowable here.
  const kokomo = net * ((kokomoPct ?? 0) / 100)
  const ownerNet = ownerGross - kokomo + (marina ?? 0)

  return {
    base,
    discountPct,
    discount,
    net,
    processingPct,
    processing,
    staff,
    incidentals,
    ownerGross,
    kokomoPct,
    kokomo,
    marina,
    ownerNet,
  }
}

export default simulate
