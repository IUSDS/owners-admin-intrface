/**
 * The seven reports, as routed tabs.
 *
 * `key` is the API-layer report key (api/reports.js), `slug` is the URL segment,
 * and `noun` is what one row of that report actually is — pagination reads
 * "12 yachts" or "3 months", never a generic "records", because the reports
 * genuinely count different things under the same `total` field.
 */
export const REPORT_TABS = [
  {
    slug: 'earnings',
    key: 'ownerEarnings',
    label: 'Earnings',
    noun: 'bookings',
    title: 'Owner earnings',
    blurb: 'What this owner earned across every eligible booking in the selected window.',
  },
  {
    slug: 'bookings',
    key: 'bookingRevenue',
    label: 'Booking Revenue',
    noun: 'bookings',
    title: 'Booking revenue',
    blurb: 'The full financial breakdown behind each booking — every charge, deduction and reimbursement.',
  },
  {
    slug: 'yachts',
    key: 'yachtPerformance',
    label: 'Yacht Performance',
    noun: 'yachts',
    title: 'Yacht performance',
    blurb: 'Which of this owner’s yachts is carrying the business.',
  },
  {
    slug: 'fuel',
    key: 'fuelCost',
    label: 'Fuel & Usage',
    noun: 'bookings',
    title: 'Fuel and usage',
    blurb: 'Gallons burned and fuel cost per booking. Fuel is reimbursed to the owner, not deducted.',
  },
  {
    slug: 'monthly',
    key: 'monthlySummary',
    label: 'Monthly',
    noun: 'months',
    title: 'Monthly summary',
    blurb: 'One combined finance line per month, bucketed by each booking’s start date.',
  },
  {
    slug: 'sources',
    key: 'kcVsKyc',
    label: 'KC vs KYC',
    noun: 'sources',
    title: 'KC vs KYC',
    blurb: 'Charter (KC) against membership and points (KYC) — how the same yachts perform on each.',
  },
  {
    slug: 'ledger',
    key: 'ledger',
    label: 'Ledger',
    noun: 'entries',
    title: 'Ledger',
    blurb: 'Every adjustment, credit, debit and recompute audit row recorded against this owner.',
  },
]

export function tabForKey(key) {
  return REPORT_TABS.find((t) => t.key === key) ?? null
}

export function tabForSlug(slug) {
  return REPORT_TABS.find((t) => t.slug === slug) ?? null
}
