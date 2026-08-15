/**
 * Snapshot field registry — label, grouping and unit for the money lines.
 *
 * Ordered the way the values hit the money, not alphabetically, so the
 * breakdown is self-documenting. Mirrors the line order already used by the
 * booking detail page's finance tab, so the same figure looks the same in both
 * places.
 *
 * Unknown keys must degrade gracefully rather than be dropped: `changed_fields`
 * can name any field the engine tracks, and a field we can't label is still a
 * field that changed.
 */

/** Left column: how the booking's revenue is reduced to the owner's share. */
export const COST_LINES = [
  { key: 'baseRate', label: 'Base rate' },
  { key: 'discountAmount', label: 'Discount', negative: true },
  { key: 'netBaseRate', label: 'Net base rate', strong: true },
  { key: 'processingFee', label: 'Processing fee' },
  { key: 'staffCost', label: 'Staff cost' },
  { key: 'incidentals', label: 'Incidentals' },
  { key: 'fuelCost', label: 'Fuel cost' },
  { key: 'marinaCommonsCharge', label: 'Marina commons' },
  { key: 'otherAdjustments', label: 'Other adjustments' },
]

/** Right column: the split and the payout. */
export const PAYOUT_LINES = [
  { key: 'kokomoShare', label: 'Kokomo share' },
  { key: 'ownerGross', label: 'Owner gross', strong: true },
  { key: 'totalExpenses', label: 'Total expenses' },
  { key: 'totalOwedToOwner', label: 'Total owed to owner', strong: true, highlight: true },
]

/** snake_case field name (as `changed_fields` sends it) → camelCase snapshot key. */
export function toCamel(field) {
  return String(field ?? '').replace(/_([a-z])/g, (_, c) => c.toUpperCase())
}

const LABELS = Object.fromEntries(
  [...COST_LINES, ...PAYOUT_LINES].map((l) => [l.key, l.label])
)

/**
 * Human label for a field name from `changed_fields`.
 * Falls back to title-casing the key ("owner_gross" → "Owner gross") so an
 * unrecognised field still reads as English.
 */
export function fieldLabel(field) {
  const camel = toCamel(field)
  if (LABELS[camel]) return LABELS[camel]
  const words = String(field ?? '').replace(/_/g, ' ').trim()
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : '—'
}

/**
 * Fields where a *rise* is good for the owner.
 *
 * Incidentals going up means the owner is charged more, so "+$5.00 incidentals"
 * is not the same kind of news as "+$5.00 owed to owner". The breakdown uses
 * this only to pick the tone of a delta, never to change its sign.
 */
const OWNER_POSITIVE = new Set(['ownerGross', 'totalOwedToOwner', 'netBaseRate', 'baseRate'])

export function deltaTone(field, delta) {
  if (delta == null || delta === 0) return 'neutral'
  const good = OWNER_POSITIVE.has(toCamel(field)) ? delta > 0 : delta < 0
  return good ? 'up' : 'down'
}
