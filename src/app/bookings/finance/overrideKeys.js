/**
 * The per-booking override contract, confirmed by the backend team (plan Q1).
 *
 * The backend accepts EXACTLY these five rule_keys and returns 400 for anything
 * else, so the picker is a closed list — there is no free-text escape hatch,
 * because every key outside this set is a guaranteed error.
 *
 * Note `fuel.price_per_gallon`: fuel is not a financial rule (it lives in fuel
 * settings), so its "global" comparison value comes from fuelSettings, not from
 * the rules list. `fuel.minimum_charge` from the original spec is outdated and
 * is not read by the current backend.
 */
export const OVERRIDE_KEYS = [
  'discount.default_percentage',
  'processing_fee.percentage',
  'revenue_share.kokomo_percentage',
  'marina.commons_charge',
  'fuel.price_per_gallon',
]

/** Which finance line each overridable key drives. */
export const LINE_BY_RULE_KEY = {
  'discount.default_percentage': 'discount',
  'processing_fee.percentage': 'processingFee',
  'revenue_share.kokomo_percentage': 'kokomoShare',
  'marina.commons_charge': 'marinaCommonsCharge',
  'fuel.price_per_gallon': 'fuelCost',
}

/** Human label + unit for each overridable key. */
export const OVERRIDE_META = {
  'discount.default_percentage': { label: 'Discount', unit: 'percent' },
  'processing_fee.percentage': { label: 'Processing fee', unit: 'percent' },
  'revenue_share.kokomo_percentage': { label: 'Kokomo revenue share', unit: 'percent' },
  'marina.commons_charge': { label: 'Marina charge', unit: 'currency' },
  'fuel.price_per_gallon': { label: 'Fuel price per gallon', unit: 'currency' },
}

/** Build { lineId: override } so each breakdown line can look itself up. */
export function overridesByLine(overrides = []) {
  const map = {}
  overrides.forEach((o) => {
    const line = LINE_BY_RULE_KEY[o.key]
    if (line) map[line] = o
  })
  return map
}

/**
 * The live global value an override replaces.
 * Fuel comes from fuel settings; everything else from the financial rules.
 */
export function globalValueFor(key, { rules = [], fuelSettings = null } = {}) {
  if (key === 'fuel.price_per_gallon') {
    if (!fuelSettings) return null
    return { value: fuelSettings.pricePerGallon, type: 'fixed', source: 'fuel settings' }
  }
  const rule = rules.find((r) => r.key === key)
  if (!rule) return null
  return { value: rule.value, type: rule.type, source: 'global rule', isActive: rule.isActive }
}
