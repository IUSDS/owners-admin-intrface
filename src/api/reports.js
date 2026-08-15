/**
 * Reporting service — seven read-only aggregations under /admin/reports.
 *
 * Conventions (matching owners.js / yachts.js / bookings.js / finance.js / ledger.js / payouts.js):
 *   - snake_case in, camelCase out
 *   - one mapper per response shape
 *   - money coerced through lib/money.js, never parsed inline
 *
 * ## Three things this module must never do
 *
 * 1. **Derive money and present it as the server's.** The confirmed payout
 *    identity does reproduce `owner_net` exactly from a report row's own fields
 *    (see `lib`-side `breakdown.js`), but that is used to *cross-check* the
 *    server, never to replace it. Where a total is summed client-side — because
 *    four of the seven reports send no money in `summary` — the UI says so.
 * 2. **Treat the two booking reports as different data.** `owner-earnings` and
 *    `booking-revenue` return identical summary keys, identical row keys and
 *    identical values in the API doc's own samples, so they share one mapper
 *    here and one table component upstream (plan Q59).
 * 3. **Send a filter the endpoint doesn't accept.** Each report echoes the
 *    filters it understood; `REPORT_FILTERS` below is that echo turned into a
 *    whitelist, so a `booking_status` never reaches the fuel report.
 *
 * Reference: OwnersApp.doc/report_module.md · plan: report_module_plan.md
 * Open questions: OwnersApp.doc/backend_open_questions.md §G (Q59–Q66)
 */
import { api } from './client.js'
import { endpoints } from './endpoints.js'
import { mapLedgerEntry } from './ledger.js'
import { toNumber } from '../lib/money.js'

// ---------------------------------------------------------------------------
// Which filter each report accepts
// ---------------------------------------------------------------------------

/**
 * Taken from each response's own `filters` echo in the API doc — not guessed.
 * The filter bar reads this to disable (with a reason) the controls a report
 * cannot honour, rather than silently dropping them.
 *
 * `kcVsKyc` has no `bookingSource` because the source *is* its grouping key.
 */
export const REPORT_FILTERS = {
  ownerEarnings: ['ownerId', 'yachtId', 'bookingSource', 'bookingStatus', 'startDate', 'endDate'],
  bookingRevenue: ['ownerId', 'yachtId', 'bookingSource', 'bookingStatus', 'startDate', 'endDate'],
  yachtPerformance: ['ownerId', 'yachtId', 'bookingSource', 'bookingStatus', 'startDate', 'endDate'],
  fuelCost: ['ownerId', 'yachtId', 'bookingSource', 'startDate', 'endDate'],
  monthlySummary: ['ownerId', 'yachtId', 'bookingSource', 'startDate', 'endDate'],
  kcVsKyc: ['ownerId', 'yachtId', 'bookingStatus', 'startDate', 'endDate'],
  ledger: ['ownerId', 'yachtId', 'category', 'entryType', 'entryStatus', 'startDate', 'endDate'],
}

/** camelCase filter name → the query parameter the backend actually reads. */
const PARAM_NAME = {
  ownerId: 'owner_id',
  yachtId: 'yacht_id',
  bookingSource: 'booking_source',
  bookingStatus: 'booking_status',
  category: 'category',
  entryType: 'entry_type',
  // The ledger report's `status` is the ENTRY status (active|voided), which is a
  // different axis from the booking status the other reports filter on. They are
  // kept apart in the client so one filter bar can carry both without collision.
  entryStatus: 'status',
  startDate: 'start_date',
  endDate: 'end_date',
}

/** Build the query for one report, dropping anything it does not accept. */
function reportQuery(reportKey, filters = {}, { limit, offset } = {}) {
  const allowed = REPORT_FILTERS[reportKey] ?? []
  const query = {}
  for (const key of allowed) {
    const value = filters[key]
    if (value !== undefined && value !== null && value !== '') query[PARAM_NAME[key]] = value
  }
  if (limit != null) query.limit = limit
  if (offset != null) query.offset = offset
  // Every documented curl sends this. `csv` is the obvious other value but is
  // undocumented (plan Q64) — export is assembled client-side until confirmed.
  query.format = 'json'
  return query
}

/**
 * Which of the filters we sent did the server not apply?
 *
 * Every report echoes a `filters` block. If we asked for `booking_source=KYC`
 * and the echo says `null`, the rows are unfiltered and the UI has to say so —
 * the alternative is an admin trusting a filter chip that did nothing.
 */
export function unappliedFilters(reportKey, sent = {}, echoed) {
  if (!echoed || typeof echoed !== 'object') return []
  const allowed = REPORT_FILTERS[reportKey] ?? []
  return allowed.filter((key) => {
    const value = sent[key]
    if (value === undefined || value === null || value === '') return false
    const param = PARAM_NAME[key]
    // A key the echo omits entirely tells us nothing; only an explicit null or
    // a disagreeing value is evidence the filter was ignored.
    if (!(param in echoed)) return false
    const back = echoed[param]
    if (back === null || back === undefined || back === '') return true

    // Prefix-tolerant on purpose: the server may normalise a plain date we sent
    // as "2026-07-01" into "2026-07-01T00:00:00". That is the filter being
    // APPLIED, not ignored, and flagging it would cry wolf on every dated query.
    const asked = String(value).toLowerCase()
    const got = String(back).toLowerCase()
    return !(got === asked || got.startsWith(asked) || asked.startsWith(got))
  })
}

// ---------------------------------------------------------------------------
// Envelope
// ---------------------------------------------------------------------------

/**
 * The shape all seven share.
 *
 * `total` counts rows at that report's OWN grain — bookings, yachts, months,
 * sources or ledger entries — so callers label pagination with the right noun
 * rather than a generic "records".
 */
function mapEnvelope(res, mapRow, mapSummary) {
  return {
    total: toNumber(res?.total) ?? 0,
    limit: toNumber(res?.limit),
    offset: toNumber(res?.offset) ?? 0,
    filters: res?.filters ?? null,
    summary: mapSummary(res?.summary ?? {}),
    rows: (res?.rows ?? []).map(mapRow),
    raw: res,
  }
}

// ---------------------------------------------------------------------------
// Row mappers
// ---------------------------------------------------------------------------

/**
 * A booking row — shared by `owner-earnings` and `booking-revenue`, whose row
 * payloads are field-for-field identical (plan Q59).
 *
 * `hours` is the booking's own duration and CAN be negative: the doc's sample
 * booking 87999209161342307 starts 363 days after it ends, giving "-8726.00".
 * It is mapped as sent and flagged at the render boundary rather than clamped —
 * a silent absolute value would hide corrupt source data.
 *
 * `ledgerTotal` is mapped but its SIGN is not committed to anywhere: it is "0"
 * in every documented sample, so whether the payout engine adds or subtracts it
 * cannot be inferred (plan Q62).
 */
export function mapBookingReportRow(r) {
  return {
    // Table keys on `id`; a booking number alone is not unique across sources.
    id: `${r.booking_source ?? ''}:${r.booking_id ?? ''}`,
    bookingId: r.booking_id ?? null,
    bookingSource: r.booking_source || '',
    ownerId: r.owner_id || null,
    ownerName: r.owner_name || null,
    yachtId: r.yacht_id || null,
    yachtName: r.yacht_name || '—',

    startAt: r.start_at || null,
    endAt: r.end_at || null,
    hours: toNumber(r.hours),
    bookingStatus: r.booking_status || '',
    contact: r.contact || null,

    baseRate: toNumber(r.base_rate),
    discountAmount: toNumber(r.discount_amount),
    netRevenue: toNumber(r.net_revenue),
    processingFee: toNumber(r.processing_fee),
    staffCost: toNumber(r.staff_cost),
    incidentals: toNumber(r.incidentals),
    fuelGallons: toNumber(r.fuel_gallons),
    fuelCost: toNumber(r.fuel_cost),
    marinaCommonsCharge: toNumber(r.marina_commons_charge),
    kokomoShare: toNumber(r.kokomo_share),
    ownerGross: toNumber(r.owner_gross),
    ledgerTotal: toNumber(r.ledger_total),
    ownerNet: toNumber(r.owner_net),

    requiresAdminFlag: Boolean(r.requires_admin_flag),
    adminMessage: r.admin_message || null,
    raw: r,
  }
}

/**
 * One yacht.
 *
 * `totalExpenses` is deliberately NOT renamed to anything friendlier. It reads
 * "0" for a yacht whose only booking carries 181.90 processing + 500 staff + 20
 * incidentals + 400 fuel, so whatever it aggregates it is not the cost of
 * running the yacht; a column headed "Expenses" beside "Revenue" would read as
 * "this yacht cost nothing" (plan Q61).
 */
export function mapYachtPerformanceRow(r) {
  return {
    id: r.yacht_id ?? null,
    yachtId: r.yacht_id || null,
    yachtName: r.yacht_name || '—',
    ownerId: r.owner_id || null,
    ownerName: r.owner_name || null,
    totalBookings: toNumber(r.total_bookings) ?? 0,
    totalNetRevenue: toNumber(r.total_net_revenue),
    totalOwnerEarnings: toNumber(r.total_owner_earnings),
    totalFuelCost: toNumber(r.total_fuel_cost),
    totalKokomoShare: toNumber(r.total_kokomo_share),
    totalExpenses: toNumber(r.total_expenses),
    averageNetRevenuePerBooking: toNumber(r.average_net_revenue_per_booking),
    raw: r,
  }
}

/** One booking, fuel columns only. Carries no end date and no money but fuel. */
export function mapFuelRow(r) {
  return {
    id: `${r.booking_source ?? ''}:${r.booking_id ?? ''}`,
    bookingId: r.booking_id ?? null,
    bookingSource: r.booking_source || '',
    yachtId: r.yacht_id || null,
    yachtName: r.yacht_name || '—',
    ownerId: r.owner_id || null,
    ownerName: r.owner_name || null,
    startAt: r.start_at || null,
    bookingStatus: r.booking_status || '',
    fuelGallons: toNumber(r.fuel_gallons),
    fuelCost: toNumber(r.fuel_cost),
    raw: r,
  }
}

/**
 * One month, keyed "YYYY-MM".
 *
 * Buckets follow the booking's `start_at`, which is why the doc's sample
 * returns a `2027-08` row: one booking's start date is a year out. Rows are
 * mapped as sent; the tab sorts and flags out-of-range months itself.
 */
export function mapMonthRow(r) {
  return {
    id: r.month ?? null,
    month: r.month || '',
    totalBookings: toNumber(r.total_bookings) ?? 0,
    totalNetRevenue: toNumber(r.total_net_revenue),
    totalOwnerEarnings: toNumber(r.total_owner_earnings),
    totalKokomoShare: toNumber(r.total_kokomo_share),
    totalFuelCost: toNumber(r.total_fuel_cost),
    totalExpenses: toNumber(r.total_expenses),
    raw: r,
  }
}

/** One booking source — KC (charter) or KYC (membership/points). */
export function mapSourceRow(r) {
  return {
    id: r.booking_source ?? null,
    bookingSource: r.booking_source || '',
    totalBookings: toNumber(r.total_bookings) ?? 0,
    totalNetRevenue: toNumber(r.total_net_revenue),
    totalOwnerEarnings: toNumber(r.total_owner_earnings),
    totalFuelCost: toNumber(r.total_fuel_cost),
    totalKokomoShare: toNumber(r.total_kokomo_share),
    averageBookingValue: toNumber(r.average_booking_value),
    raw: r,
  }
}

// ---------------------------------------------------------------------------
// Summary mappers
// ---------------------------------------------------------------------------

/** The 11-key money summary shared by `owner-earnings` and `booking-revenue`. */
export function mapMoneySummary(s = {}) {
  return {
    netRevenue: toNumber(s.total_net_revenue),
    ownerGross: toNumber(s.total_owner_gross),
    kokomoShare: toNumber(s.total_kokomo_share),
    marinaCommonsCharge: toNumber(s.total_marina_commons_charge),
    fuelCost: toNumber(s.total_fuel_cost),
    ledgerTotal: toNumber(s.total_ledger_total),
    ownerNet: toNumber(s.total_owner_net),
    processingFee: toNumber(s.total_processing_fee),
    staffCost: toNumber(s.total_staff_cost),
    incidentals: toNumber(s.total_incidentals),
    bookings: toNumber(s.total_bookings) ?? 0,
  }
}

/**
 * Yacht-performance, monthly-summary and kc-vs-kyc send COUNTS ONLY — no money
 * at all. Their tabs sum the rows themselves and label the tiles accordingly;
 * nothing here invents a total the server didn't send.
 */
function mapCountSummary(s = {}) {
  return {
    yachts: toNumber(s.total_yachts),
    months: toNumber(s.total_months),
    sourcesCompared: toNumber(s.sources_compared),
    bookings: toNumber(s.total_bookings) ?? 0,
  }
}

function mapFuelSummary(s = {}) {
  return {
    bookings: toNumber(s.total_bookings) ?? 0,
    bookingsWithFuelUsage: toNumber(s.bookings_with_fuel_usage) ?? 0,
    gallons: toNumber(s.total_gallons),
    fuelCost: toNumber(s.total_fuel_cost),
  }
}

/**
 * The ledger report's totals.
 *
 * `net` is the server's own `total_debit − total_credit`, and it is correct
 * arithmetic — but in the doc's sample 6 of the 7 rows are `source: "system"`
 * recompute audit deltas, so "60.00" is not sixty dollars of anything. It is
 * mapped verbatim and rendered under an explicit label, with the admin/system
 * split shown separately (plan Q63).
 */
function mapLedgerSummary(s = {}) {
  return {
    totalEntries: toNumber(s.total_entries) ?? 0,
    totalDebit: toNumber(s.total_debit),
    totalCredit: toNumber(s.total_credit),
    net: toNumber(s.net),
  }
}

// ---------------------------------------------------------------------------
// Fetchers
// ---------------------------------------------------------------------------

const REPORTS = {
  ownerEarnings: { path: endpoints.reports.ownerEarnings, row: mapBookingReportRow, summary: mapMoneySummary },
  bookingRevenue: { path: endpoints.reports.bookingRevenue, row: mapBookingReportRow, summary: mapMoneySummary },
  yachtPerformance: { path: endpoints.reports.yachtPerformance, row: mapYachtPerformanceRow, summary: mapCountSummary },
  fuelCost: { path: endpoints.reports.fuelCost, row: mapFuelRow, summary: mapFuelSummary },
  monthlySummary: { path: endpoints.reports.monthlySummary, row: mapMonthRow, summary: mapCountSummary },
  kcVsKyc: { path: endpoints.reports.kcVsKyc, row: mapSourceRow, summary: mapCountSummary },
  ledger: { path: endpoints.reports.ledger, row: mapLedgerEntry, summary: mapLedgerSummary },
}

/**
 * Fetch one report.
 *
 * @param {keyof typeof REPORTS} reportKey
 * @param {object} filters  camelCase; anything the report doesn't accept is dropped
 * @param {{limit?: number, offset?: number}} page
 */
export async function fetchReport(reportKey, filters = {}, { limit, offset } = {}) {
  const spec = REPORTS[reportKey]
  if (!spec) throw new Error(`Unknown report "${reportKey}"`)
  const res = await api.get(spec.path, { query: reportQuery(reportKey, filters, { limit, offset }) })
  const mapped = mapEnvelope(res, spec.row, spec.summary)
  return { ...mapped, reportKey, unapplied: unappliedFilters(reportKey, filters, mapped.filters) }
}

/** Named wrappers, so call sites read as the report they mean. */
export const listOwnerEarnings = (f, p) => fetchReport('ownerEarnings', f, p)
export const listBookingRevenue = (f, p) => fetchReport('bookingRevenue', f, p)
export const listYachtPerformance = (f, p) => fetchReport('yachtPerformance', f, p)
export const listFuelCost = (f, p) => fetchReport('fuelCost', f, p)
export const listMonthlySummary = (f, p) => fetchReport('monthlySummary', f, p)
export const listSourceComparison = (f, p) => fetchReport('kcVsKyc', f, p)
export const listReportLedger = (f, p) => fetchReport('ledger', f, p)

/**
 * Every row for the current filter, gathered by walking `offset`.
 *
 * This backs CSV export. It exists because `format=csv` is undocumented (plan
 * Q64) and an export that silently covers only the visible page is worse than
 * no export at all: the file looks complete.
 *
 * `maxRows` is a genuine cap, not a silent truncation — the caller is told when
 * it bites so the UI can say the file is partial.
 */
export async function fetchAllReportRows(
  reportKey,
  filters = {},
  { pageSize = 200, maxRows = 5000, onProgress } = {}
) {
  // `total` is taken from the FIRST page and not refreshed: a walk that re-read
  // it each time would chase a moving target if a recompute landed mid-export,
  // and could loop or stop early. One consistent target, then walk to it.
  const first = await fetchReport(reportKey, filters, { limit: pageSize, offset: 0 })
  const total = first.total
  const rows = [...first.rows]
  onProgress?.(rows.length, total)

  let offset = pageSize
  while (first.rows.length > 0 && rows.length < total && rows.length < maxRows) {
    const page = await fetchReport(reportKey, filters, { limit: pageSize, offset })
    // A page that comes back empty ends the walk regardless of what `total` said.
    if (page.rows.length === 0) break
    rows.push(...page.rows)
    onProgress?.(rows.length, total)
    offset += pageSize
  }

  const capped = rows.slice(0, maxRows)
  return { rows: capped, total, truncated: capped.length < total }
}
