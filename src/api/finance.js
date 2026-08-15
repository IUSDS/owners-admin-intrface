/**
 * Finance service — wraps the financial-rules, fuel, tour-pricing, override and
 * recompute endpoints, and normalises the payloads into the shape the UI wants.
 *
 * Conventions (matching owners.js / yachts.js / bookings.js):
 *   - snake_case in, camelCase out
 *   - one mapper per response shape
 *   - money coerced through lib/money.js, never parsed inline
 *
 * Reference: OwnersApp.doc/finance_module.md
 * Open questions: OwnersApp.doc/backend_open_questions.md · answered: questions.md
 */
import { api, ApiError } from './client.js'
import { endpoints } from './endpoints.js'
import { toNumber, toBool } from '../lib/money.js'

// ---------------------------------------------------------------------------
// Mappers
// ---------------------------------------------------------------------------

/**
 * A financial rule. `value` is the parsed number for maths/display; `rawValue`
 * keeps the server's string so a PUT round-trips byte-identical when untouched.
 */
export function mapRule(r) {
  return {
    id: r.id,
    key: r.rule_key,
    value: toNumber(r.rule_value),
    rawValue: r.rule_value,
    type: r.rule_type || 'fixed', // 'percentage' | 'fixed'
    isActive: toBool(r.is_active),
    createdAt: r.created_at || null,
    updatedAt: r.updated_at || null,
  }
}

export function mapFuelSettings(f) {
  if (!f) return null
  return {
    id: f.id,
    pricePerGallon: toNumber(f.price_per_gallon),
    unit: f.unit || 'gallon',
    isActive: toBool(f.is_active),
    updatedAt: f.updated_at || null,
  }
}

export function mapFuelHistoryEntry(h) {
  return {
    id: h.id,
    pricePerGallon: toNumber(h.price_per_gallon),
    unit: h.unit || 'gallon',
    effectiveDate: h.effective_date || h.created_at || null,
    changedBy: h.changed_by || null,
    createdAt: h.created_at || null,
  }
}

/**
 * A tour-pricing row. `kcPrice` is derived server-side
 * (kyc_points × dollar_per_point) and is read-only here — the PATCH response is
 * always treated as authoritative for it.
 */
export function mapTourPricing(p) {
  return {
    id: p.id,
    yachtId: p.yacht_id,
    yachtName: p.yacht_name || '—',
    tourTypeId: p.tour_type_id,
    tourTypeName: p.tour_type_name || '—',
    kycPoints: toNumber(p.kyc_points),
    dollarPerPoint: toNumber(p.dollar_per_point),
    kcPrice: toNumber(p.kc_price),
  }
}

export function mapOverride(o) {
  return {
    id: o.id,
    bookingId: o.booking_id,
    bookingSource: o.booking_source || '',
    key: o.rule_key,
    value: toNumber(o.rule_value),
    rawValue: o.rule_value,
    createdBy: o.created_by || null,
    createdAt: o.created_at || null,
    updatedAt: o.updated_at || null,
  }
}

/**
 * The saved finance result for one booking (GET /admin/bookings/{id}/finance).
 *
 * Tolerates all three spellings of the payout field — `owner_net`,
 * `total_owed_to_owner` and `owner_owed_amount` are confirmed aliases for the
 * same final figure, differing only by which endpoint returned them (plan Q5).
 */
export function mapBookingFinance(f) {
  if (!f) return null
  const payout =
    f.owner_net != null
      ? f.owner_net
      : f.total_owed_to_owner != null
        ? f.total_owed_to_owner
        : f.owner_owed_amount
  return {
    bookingId: f.booking_id,
    bookingSource: f.booking_source || '',
    yachtId: f.yacht_id || null,
    yachtName: f.yacht_name || '—',
    ownerId: f.owner_id || null,
    startAt: f.start_at || null,
    endAt: f.end_at || null,
    hours: toNumber(f.hours),

    baseRate: toNumber(f.base_rate),
    discountAmount: toNumber(f.discount_amount),
    netBaseRate: toNumber(f.net_base_rate),
    processingFee: toNumber(f.processing_fee),
    staffCost: toNumber(f.staff_cost),
    incidentals: toNumber(f.incidentals),
    fuelCost: toNumber(f.fuel_cost),
    marinaCommonsCharge: toNumber(f.marina_commons_charge),
    otherAdjustments: toNumber(f.other_adjustments),
    kokomoShare: toNumber(f.kokomo_share),
    ownerGross: toNumber(f.owner_gross),
    totalExpenses: toNumber(f.total_expenses),
    ownerNet: toNumber(payout),
    totalOwedToOwner: toNumber(payout),

    requiresAdminFlag: Boolean(f.requires_admin_flag),
    adminMessage: f.admin_message || null,
    lastSyncedAt: f.last_synced_at || null,
  }
}

/**
 * Normalise the three differing recompute response shapes into one so a single
 * result component renders every scope.
 *
 * IMPORTANT: the per-booking endpoint returns HTTP 200 with a non-success
 * status (e.g. "missing_owner_mapping"). `ok` is false in that case — treating
 * a 200 as success here is the easiest bug to ship in this module.
 */
export function mapRecomputeResult(r = {}, scope = 'all') {
  const status = r.status || 'unknown'
  return {
    scope, // 'all' | 'owner' | 'booking'
    status,
    ok: status === 'success',
    counts: {
      ownersTotal: toNumber(r.owners_total),
      ownersProcessed: toNumber(r.owners_processed),
      ownersFailed: toNumber(r.owners_failed),
      bookingsProcessed: toNumber(r.bookings_processed),
      bookingsUpdated: toNumber(r.bookings_updated),
      bookingsUnchanged: toNumber(r.bookings_unchanged),
      bookingsFailed: toNumber(r.bookings_failed),
    },
    // Per-booking scope extras
    bookingId: r.booking_id ?? null,
    bookingSource: r.booking_source || null,
    yachtId: r.yacht_id || null,
    ownerId: r.owner_id ?? null,
    updated: r.updated ?? null,
    totalOwedToOwner: toNumber(r.total_owed_to_owner),
    raw: r,
  }
}

// ---------------------------------------------------------------------------
// Financial rules
// ---------------------------------------------------------------------------

/**
 * GET /admin/financial-rules/ — returns rules *and* the active fuel settings in
 * one payload, so this single call seeds the whole finance config context.
 */
export async function listFinancialRules() {
  const res = await api.get(endpoints.finance.rules)
  return {
    rules: (res?.rules ?? []).map(mapRule),
    fuelSettings: mapFuelSettings(res?.fuel_settings),
  }
}

/** PUT /admin/financial-rules/rules — update one rule (also the soft delete). */
export async function updateFinancialRule({ key, value, type, isActive }) {
  return api.put(endpoints.finance.rulesWrite, {
    json: {
      rule_key: key,
      rule_value: String(value),
      rule_type: type,
      is_active: Boolean(isActive),
    },
  })
}

/**
 * POST /admin/financial-rules/rules — create rules. The endpoint takes an
 * ARRAY and answers with { status, created[], errors[] }, where a 409 in
 * errors[] means that rule_key already exists (use PUT instead).
 *
 * Returns the per-key outcome so the UI can render it row by row rather than
 * collapsing a partial success into one misleading toast.
 */
export async function createFinancialRules(rules) {
  const res = await api.post(endpoints.finance.rulesWrite, {
    json: rules.map((r) => ({
      rule_key: r.key,
      rule_value: String(r.value),
      rule_type: r.type,
      is_active: r.isActive !== false,
    })),
  })
  return {
    status: res?.status || 'unknown',
    created: (res?.created ?? []).map((c) => ({
      key: c.rule_key,
      value: toNumber(c.rule_value),
      type: c.rule_type,
      isActive: toBool(c.is_active),
    })),
    errors: (res?.errors ?? []).map((e) => ({
      key: e.rule_key,
      statusCode: e.status_code,
      detail: e.detail || 'Could not be created.',
    })),
  }
}

// ---------------------------------------------------------------------------
// Fuel settings
// ---------------------------------------------------------------------------

/**
 * GET /admin/financial-rules/fuel-settings.
 * Returns null when fuel pricing has never been configured (fresh environment),
 * which is what unlocks the guarded initialise path in the UI.
 */
export async function getFuelSettings() {
  try {
    const res = await api.get(endpoints.finance.fuelSettings)
    return mapFuelSettings(res?.fuel_settings)
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null
    throw err
  }
}

/** PUT /admin/financial-rules/fuel-settings — the normal update path. */
export async function updateFuelSettings({ pricePerGallon, unit }) {
  return api.put(endpoints.finance.fuelSettings, {
    json: { price_per_gallon: Number(pricePerGallon), unit },
  })
}

/**
 * POST /admin/financial-rules/fuel-settings — first-time initialisation only.
 * 409s once a setting exists; the UI only ever reaches this from the empty
 * state, so the conflict can't be triggered from a normal edit.
 */
export async function createFuelSettings({ pricePerGallon, unit }) {
  return api.post(endpoints.finance.fuelSettings, {
    json: { price_per_gallon: Number(pricePerGallon), unit },
  })
}

/** GET /admin/finance/fuel/history — newest first. */
export async function listFuelHistory() {
  const res = await api.get(endpoints.finance.fuelHistory)
  const rows = (res?.history ?? []).map(mapFuelHistoryEntry)
  return rows.sort((a, b) => new Date(b.effectiveDate ?? 0) - new Date(a.effectiveDate ?? 0))
}

// ---------------------------------------------------------------------------
// Tour pricing
// ---------------------------------------------------------------------------

/** GET /admin/finance/tour-pricing — flat array across all yachts. */
export async function listTourPricing() {
  const res = await api.get(endpoints.finance.tourPricing)
  return (res?.tour_pricing ?? []).map(mapTourPricing)
}

/**
 * GET /admin/finance/tour-pricing/catalog/{yacht_id} — every tour type for the
 * yacht, including ones with no pricing configured (`is_configured: false`,
 * all pricing fields null). This is what surfaces *missing* prices, which is
 * more actionable than only listing the ones that exist.
 */
export async function getTourPricingCatalog(yachtId) {
  const res = await api.get(endpoints.finance.tourPricingCatalog(yachtId))
  const rows = res?.tour_pricing ?? res?.catalog ?? (Array.isArray(res) ? res : [])
  return rows.map((p) => ({
    ...mapTourPricing(p),
    // Unconfigured rows have no pricing id, so they cannot be PATCHed.
    id: p.pricing_id ?? p.id ?? null,
    isConfigured: p.is_configured !== false && (p.pricing_id ?? p.id) != null,
  }))
}

/** PATCH /admin/finance/tour-pricing/{id} — returns the recomputed row. */
export async function updateTourPricing(id, { kycPoints, dollarPerPoint }) {
  const res = await api.patch(endpoints.finance.tourPricingUpdate(id), {
    json: { kyc_points: Number(kycPoints), dollar_per_point: Number(dollarPerPoint) },
  })
  return mapTourPricing(res?.tour_pricing ?? res)
}

// ---------------------------------------------------------------------------
// Booking overrides
// ---------------------------------------------------------------------------

/** GET /admin/finance/bookings/{id}/override. */
export async function listBookingOverrides(bookingId) {
  const res = await api.get(endpoints.finance.bookingOverrides(bookingId))
  return {
    bookingId: res?.booking_id ?? bookingId,
    bookingSource: res?.booking_source || '',
    overrides: (res?.overrides ?? []).map(mapOverride),
  }
}

/**
 * Create or replace one override — a single POST.
 *
 * Confirmed as an upsert by the backend team (plan Q2): an existing rule_key is
 * updated in place and never 409s, so adding and editing are the same request.
 *
 * `rule_key` is validated server-side against the five supported keys and 400s
 * on anything else, which is why the UI picker is a closed list.
 * See src/app/bookings/finance/overrideKeys.js.
 */
export async function setBookingOverride(bookingId, key, value) {
  return api.post(endpoints.finance.bookingOverrides(bookingId), {
    json: { rule_key: key, rule_value: Number(value) },
  })
}

/** DELETE /admin/finance/bookings/{id}/override/{rule_key}. */
export async function deleteBookingOverride(bookingId, key) {
  return api.delete(endpoints.finance.bookingOverride(bookingId, key))
}

// ---------------------------------------------------------------------------
// Booking finance snapshot
// ---------------------------------------------------------------------------

/**
 * GET /admin/bookings/{id}/finance — the saved finance result plus its ledger.
 * Used to refresh just the finance block after a recompute or override change,
 * instead of refetching the whole booking.
 */
export async function getBookingFinance(bookingId) {
  const res = await api.get(endpoints.finance.bookingFinance(bookingId))
  return {
    finance: mapBookingFinance(res),
    ledgerEntries: res?.ledger_entries ?? [],
  }
}

// ---------------------------------------------------------------------------
// Recompute
// ---------------------------------------------------------------------------

/** POST /admin/finance/recompute-all — every booking of every active owner. */
export async function recomputeAll() {
  return mapRecomputeResult(await api.post(endpoints.finance.recomputeAll), 'all')
}

/** POST /admin/owners/{id}/recompute-finance — one owner's bookings. */
export async function recomputeOwner(ownerId) {
  return mapRecomputeResult(await api.post(endpoints.finance.recomputeOwner(ownerId)), 'owner')
}

/** POST /admin/bookings/{id}/recompute-finance — one booking. */
export async function recomputeBooking(bookingId) {
  return mapRecomputeResult(await api.post(endpoints.finance.recomputeBooking(bookingId)), 'booking')
}
