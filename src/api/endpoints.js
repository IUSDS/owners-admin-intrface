/**
 * Single source of truth for every backend endpoint.
 *
 * Keep paths RELATIVE to the API base URL (config.apiBaseUrl). The backend
 * mounts routes with trailing slashes, so preserve them here.
 * Group by domain; add new endpoints to the matching group.
 */

export const endpoints = {
  auth: {
    login: '/admin/auth/login/',
    logout: '/admin/auth/logout/',
    currentAdmin: '/admin/auth/current-admin/',
  },
  owners: {
    list: '/admin/owners/',
    deleted: '/admin/owners/deleted',
    detail: (id) => `/admin/owners/${id}`,
    update: (id) => `/admin/owners/${id}`,
    delete: (id) => `/admin/owners/${id}/delete`,
    restore: (id) => `/admin/owners/${id}/restore`,
    resetPassword: (id) => `/admin/owners/${id}/reset-password`,
    yachts: (id) => `/admin/owners/${id}/yachts`,
    bookings: (id) => `/admin/owners/${id}/bookings`,
  },
  yachts: {
    list: '/admin/yachts/',
    create: '/admin/yachts/',
    detail: (id) => `/admin/yachts/${id}`,
    update: (id) => `/admin/yachts/${id}`,
    assignOwner: (id) => `/admin/yachts/${id}/owners`,
    removeOwner: (yachtId, ownerId) => `/admin/yachts/${yachtId}/owners/${ownerId}`,
  },
  bookings: {
    list: '/admin/bookings/',
    detail: (id) => `/admin/bookings/${id}`,
    review: (id) => `/admin/bookings/${id}`,
  },
  geographies: {
    list: '/admin/geographies/',
  },
  /**
   * Finance. Grouped by domain even though the backend spreads these across
   * three different path prefixes (/admin/financial-rules, /admin/finance, and
   * /admin/{bookings,owners}/…/recompute-finance). Paths are preserved exactly.
   * Reference: OwnersApp.doc/finance_module.md
   */
  finance: {
    rules: '/admin/financial-rules/',
    rulesWrite: '/admin/financial-rules/rules',
    fuelSettings: '/admin/financial-rules/fuel-settings',
    fuelHistory: '/admin/finance/fuel/history',
    tourPricing: '/admin/finance/tour-pricing',
    tourPricingUpdate: (id) => `/admin/finance/tour-pricing/${id}`,
    // All tour types for a yacht, including unpriced ones (is_configured: false).
    tourPricingCatalog: (yachtId) => `/admin/finance/tour-pricing/catalog/${yachtId}`,
    // rule_key is user-creatable and contains dots — always encode it.
    bookingOverrides: (bookingId) => `/admin/finance/bookings/${bookingId}/override`,
    bookingOverride: (bookingId, ruleKey) =>
      `/admin/finance/bookings/${bookingId}/override/${encodeURIComponent(ruleKey)}`,
    bookingFinance: (bookingId) => `/admin/bookings/${bookingId}/finance`,
    recomputeAll: '/admin/finance/recompute-all',
    recomputeBooking: (bookingId) => `/admin/bookings/${bookingId}/recompute-finance`,
    recomputeOwner: (ownerId) => `/admin/owners/${ownerId}/recompute-finance`,
  },
  /**
   * Expense ledger + finance snapshots.
   *
   * These paths follow the API doc's *curls*, not its headings — the headings
   * say `/admin/expense-ledger` and `/admin/expense-ledger/{id}/void` while
   * every executed request in the doc uses `/entries`. Curls win.
   * Reference: OwnersApp.doc/ledgersAndSnapshot_module.md
   */
  ledger: {
    entries: '/admin/expense-ledger/entries',
    entry: (id) => `/admin/expense-ledger/entries/${id}`,
    voidEntry: (id) => `/admin/expense-ledger/entries/${id}/void`,
    bookingSnapshot: (bookingId) => `/admin/bookings/${bookingId}/snapshot`,
  },
  /**
   * Payout batches — prepare, review, approve and record owner payments.
   *
   * `ownerBatches`/`ownerBatch` are NOT under `/admin/`, but they are the
   * documented admin-facing owner payout history (doc §10/§11 describe them as
   * feeding the "admin owner profile"). They take the owner id from the URL
   * rather than the token, so they are not `/owner/self`-style endpoints.
   * Reference: OwnersApp.doc/payout_module.md
   */
  payouts: {
    list: '/admin/payouts/',
    create: '/admin/payouts/',
    detail: (batchId) => `/admin/payouts/${batchId}`,
    eligibleBookings: (batchId) => `/admin/payouts/${batchId}/eligible-bookings`,
    items: (batchId) => `/admin/payouts/${batchId}/items`,
    adjustments: (batchId) => `/admin/payouts/${batchId}/adjustments`,
    submit: (batchId) => `/admin/payouts/${batchId}/submit`,
    approve: (batchId) => `/admin/payouts/${batchId}/approve`,
    markPaid: (batchId) => `/admin/payouts/${batchId}/mark-paid`,
    cancel: (batchId) => `/admin/payouts/${batchId}/cancel`,
    reopen: (batchId) => `/admin/payouts/${batchId}/reopen`,
    ownerBatches: (ownerId) => `/owners/${ownerId}/payouts`,
    ownerBatch: (ownerId, batchId) => `/owners/${ownerId}/payouts/${batchId}`,
  },
  /**
   * Reporting — seven read-only aggregations over the same booking/finance data.
   *
   * Every one shares the `{ total, limit, offset, filters, summary, rows }`
   * envelope and takes `limit`/`offset`/`format`; they differ in the grain of a
   * row and in which filters they accept (see REPORT_FILTERS in api/reports.js).
   * Nothing in this group mutates anything.
   * Reference: OwnersApp.doc/report_module.md · plan: report_module_plan.md
   */
  reports: {
    ownerEarnings: '/admin/reports/owner-earnings',
    yachtPerformance: '/admin/reports/yacht-performance',
    bookingRevenue: '/admin/reports/booking-revenue',
    fuelCost: '/admin/reports/fuel-cost',
    monthlySummary: '/admin/reports/monthly-summary',
    kcVsKyc: '/admin/reports/kc-vs-kyc',
    ledger: '/admin/reports/ledger',
  },
}

export default endpoints
