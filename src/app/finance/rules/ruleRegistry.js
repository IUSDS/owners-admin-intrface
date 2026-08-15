/**
 * Presentation registry for financial rules.
 *
 * The rule vocabulary is open-ended — the API doc's own POST example creates
 * four keys that don't appear in the GET response — so this registry is
 * *polish, never a gate*. Any unknown rule_key still renders, is still
 * editable, and simply lands in the "Other rules" group with a title derived
 * from its key.
 *
 * `order` is the sequence in which the value hits the money, not the
 * alphabet. Ordering the cards along the calculation makes the configuration
 * self-documenting.
 */

export const GROUPS = [
  {
    id: 'split',
    title: 'Revenue & Split',
    hint: 'How gross booking revenue is discounted and divided.',
  },
  {
    id: 'costs',
    title: 'Operating Costs',
    hint: 'Amounts deducted before the owner is paid.',
  },
  {
    id: 'other',
    title: 'Other rules',
    hint: 'Rules not yet catalogued in the admin UI. Fully editable.',
  },
]

/**
 * risk: 'high' rules get a typed confirmation before saving — they move every
 * payout in the business, so the friction is warranted. Everything else gets a
 * single confirm step.
 */
export const RULE_REGISTRY = {
  'discount.default_percentage': {
    label: 'Default discount',
    group: 'split',
    order: 10,
    type: 'percentage',
    description: 'Reduces the base rate before any other calculation.',
    defaultValue: '10',
  },
  'processing_fee.percentage': {
    label: 'Processing fee',
    group: 'split',
    order: 20,
    type: 'percentage',
    description: 'Charged on the net base rate. Commonly overridden per booking.',
    defaultValue: '5',
  },
  'revenue_share.kokomo_percentage': {
    label: 'Kokomo revenue share',
    group: 'split',
    order: 30,
    type: 'percentage',
    risk: 'high',
    description: "Kokomo's cut of the net base rate. Changing this moves every payout.",
    defaultValue: '20',
  },
  'owner.default_percentage': {
    label: 'Owner revenue share',
    group: 'split',
    order: 40,
    type: 'percentage',
    risk: 'high',
    description: "The owner's share of the net base rate.",
    defaultValue: '80',
  },
  'staff.default_amount': {
    label: 'Staff cost',
    group: 'costs',
    order: 50,
    type: 'fixed',
    description: 'Flat crew cost applied per booking.',
    defaultValue: '500',
  },
  'marina.commons_charge': {
    label: 'Marina commons charge',
    group: 'costs',
    order: 60,
    type: 'fixed',
    description: 'Flat marina charge applied per booking.',
    defaultValue: '100',
  },
  'fuel.minimum_charge': {
    label: 'Fuel minimum charge',
    group: 'costs',
    order: 70,
    type: 'fixed',
    // Confirmed outdated by the backend team — the current engine does not read
    // it. Kept so an existing row still renders with a proper label, but
    // excluded from the "add from catalog" list so we don't create dead rules.
    deprecated: true,
    description:
      'Not used by the current finance engine. Kept for existing installations only.',
    defaultValue: '25',
  },
  'incidentals.default_amount': {
    label: 'Incidentals',
    group: 'costs',
    order: 80,
    type: 'fixed',
    description: 'Default incidentals allowance per booking.',
    defaultValue: '50',
  },
  'addon.default_markup_percentage': {
    label: 'Add-on markup',
    group: 'costs',
    order: 90,
    type: 'percentage',
    description: 'Markup applied to booking add-ons.',
    defaultValue: '10',
  },
}

/** Turn `foo.bar_baz` into "Foo · bar baz" so unknown keys still read as English. */
export function humaniseKey(key = '') {
  const [head, ...rest] = key.split('.')
  const tail = rest.join('.').replace(/_/g, ' ')
  const title = head.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
  return tail ? `${title} · ${tail}` : title
}

/** Registry entry for a key, with a graceful fallback for unknown keys. */
export function describeRule(key) {
  const known = RULE_REGISTRY[key]
  if (known) return { ...known, key, known: true }
  return {
    key,
    known: false,
    label: humaniseKey(key),
    group: 'other',
    order: 500,
    description: '',
  }
}

/** Sort rules along the calculation pipeline, unknown keys last (then A→Z). */
export function sortRules(rules) {
  return [...rules].sort((a, b) => {
    const da = describeRule(a.key)
    const db = describeRule(b.key)
    if (da.order !== db.order) return da.order - db.order
    return a.key.localeCompare(b.key)
  })
}

/** Group sorted rules into the display groups, dropping empty groups. */
export function groupRules(rules) {
  const sorted = sortRules(rules)
  return GROUPS.map((g) => ({
    ...g,
    rules: sorted.filter((r) => describeRule(r.key).group === g.id),
  })).filter((g) => g.rules.length > 0)
}

/**
 * Catalogued keys that don't exist yet — the one-click "add from catalog" set.
 * Deprecated keys are excluded: offering to create a rule the engine ignores
 * would be worse than not offering it at all.
 */
export function catalogGaps(existingRules = []) {
  const have = new Set(existingRules.map((r) => r.key))
  return Object.entries(RULE_REGISTRY)
    .filter(([key, meta]) => !have.has(key) && !meta.deprecated)
    .map(([key, meta]) => ({ key, ...meta }))
    .sort((a, b) => a.order - b.order)
}
