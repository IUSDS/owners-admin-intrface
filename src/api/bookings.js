/**
 * Bookings service — wraps the /admin/bookings endpoints and normalises the
 * backend payloads into the shape the UI expects.
 *
 * Admin-centric mapping: the admin reviews bookings by *name*, never by
 * internal id. Yacht / owner ids are carried only to build deep links to their
 * detail pages; the UI always displays yacht_name / owner_name. The one id we
 * surface directly is the booking reference number itself.
 *
 * Reference: OwnersApp.doc/bookings_module.md
 */
import { api } from './client.js'
import { endpoints } from './endpoints.js'

/** Parse a money-ish value ("0.00", 3990, null, "") into a Number or null. */
const num = (v) => (v === '' || v == null ? null : Number(v))

// ---------------------------------------------------------------------------
// Mappers
// ---------------------------------------------------------------------------

/** Map a list row (GET /admin/bookings) into the ledger row shape. */
export function mapBookingRow(b) {
  return {
    id: b.booking_id,
    source: b.source || '',
    yachtId: b.yacht_id || null,
    yachtName: b.yacht_name || '—',
    ownerId: b.owner_id || null,
    ownerName: b.owner_name || '—',
    customer: b.customer || '',
    tourType: b.tour_type || '',
    date: b.date || null,
    total: num(b.total),
    status: (b.status || '').toString(),
  }
}

/** Map the finance snapshot block (kokomo's computed figures). */
function mapFinance(f) {
  return {
    baseRate: num(f.base_rate),
    discountAmount: num(f.discount_amount),
    netBaseRate: num(f.net_base_rate),
    processingFee: num(f.processing_fee),
    staffCost: num(f.staff_cost),
    incidentals: num(f.incidentals),
    fuelCost: num(f.fuel_cost),
    marinaCommonsCharge: num(f.marina_commons_charge),
    otherAdjustments: num(f.other_adjustments),
    kokomoShare: num(f.kokomo_share),
    ownerGross: num(f.owner_gross),
    totalExpenses: num(f.total_expenses),
    // owner_net / total_owed_to_owner / owner_owed_amount are confirmed aliases
    // for the same final payout; endpoints differ in which name they return.
    totalOwedToOwner: num(
      f.total_owed_to_owner ?? f.owner_net ?? f.owner_owed_amount
    ),
    requiresAdminFlag: Boolean(f.requires_admin_flag),
    adminMessage: f.admin_message || null,
    lastSyncedAt: f.last_synced_at || null,
  }
}

/** Map a single ledger entry. */
function mapLedgerEntry(l) {
  return {
    id: l.id,
    type: (l.entry_type || '').toLowerCase(), // 'credit' | 'debit'
    item: l.expense_item || '—',
    category: l.category || '—',
    srqCost: num(l.srq_cost),
    markUpPercentage: l.mark_up_percentage,
    chargeableCost: num(l.chargeable_cost),
    date: l.expense_date || l.created_at || null,
    createdAt: l.created_at || null,
  }
}

/** Map the admin review block (GET detail) or the flat PATCH response. */
export function mapReview(r = {}) {
  return {
    reviewed: Boolean(r.reviewed),
    internalNotes: r.internal_notes || '',
    reviewedBy: r.reviewed_by || null,
    reviewedAt: r.reviewed_at || null,
  }
}

/**
 * Map the full detail payload (GET /admin/bookings/{id}) into a clean,
 * admin-facing shape grouped by concern. The backend returns each field both
 * flattened on `booking` and nested under `booking.raw`; we read the flattened
 * copy first and fall back to raw (a couple of keys are spelled differently
 * across the two, handled explicitly below).
 */
export function mapBookingDetail(res) {
  const b = res.booking || {}
  const raw = b.raw || {}
  const map = res.yacht_owner_mapping || {}
  const g = (k) => (b[k] != null ? b[k] : raw[k]) // flattened, else raw

  return {
    id: b.booking_id || raw.booking_id,
    source: b.booking_source || '',
    sourceTable: b.source_table || '',
    pricingStrategy: b.pricing_strategy || '',
    dashboardUrl: g('dashboard_url') || '',
    createdAt: g('created_at') || null,
    startAt: g('start_at') || null,
    endAt: g('end_at') || null,
    vesselName: g('vessel_name') || '',
    tourType: g('tour_type') || '',
    pickupPoint: g('pickup_point') || null,
    status: (g('booking_status') || '').toString(),
    captainAssigned: g('captain_assigned') || null,

    // Guests & add-ons
    adults: g('number_of_adults'),
    kids: g('number_of_kids'),
    adultBeverages: g('adult_beverages'),
    cateringOption: g('catering_option'),
    tubing: g('tubing'),
    eFoilCount: g('e_foil_count'),
    seaBobCount: b.seabob_count != null ? b.seabob_count : raw.sea_bob_count, // key differs
    jetSkiCount: g('jet_ski_count'),
    otherAddOns: (b.other_addons != null ? b.other_addons : raw.other_add_ons) || '', // key differs
    otherCost: num(g('other_cost')),
    otherCostDesc: g('other_cost_desc') || '',
    staffGratuity: num(g('staff_gratuity')),
    fuelGallons: g('fuel_gallons'),

    // Payment figures as reported by the source (display strings kept as-is)
    payments: {
      invoicePrice: g('invoice_price_display'),
      amountPaid: g('amount_paid_display'),
      subtotal: g('receipt_subtotal_display'),
      taxes: g('receipt_taxes_display'),
      total: g('receipt_total_display'),
      amountDue: num(g('amount_due')),
      bookingFee: num(g('booking_fee')),
    },

    // Points economy (KYC / points_based bookings only)
    points: {
      cost: g('points_cost'),
      balanceAfter: g('balance_after_booking'),
      discountPercentage: g('discount_percentage'),
      discountName: g('discount_name'),
    },

    mapping: {
      matched: Boolean(map.matched),
      yachtId: map.yacht_id || null,
      yachtName: map.yacht_name || g('vessel_name') || '—',
      ownerId: map.owner_id || null,
      ownerName: map.owner_name || '—',
    },

    finance: res.finance_snapshot ? mapFinance(res.finance_snapshot) : null,
    ledger: (res.ledger_entries || []).map(mapLedgerEntry),
    review: mapReview(res.review || {}),
  }
}

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

/**
 * GET /admin/bookings/ — paginated ledger.
 * Filters (all optional): source, status, customer, yacht, owner, tourType,
 * dateFrom, dateTo.
 */
export async function listBookings({
  page = 1,
  limit = 50,
  source,
  status,
  customer,
  yacht,
  owner,
  tourType,
  dateFrom,
  dateTo,
} = {}) {
  const res = await api.get(endpoints.bookings.list, {
    query: {
      page,
      limit,
      source: source || undefined,
      booking_status: status || undefined,
      customer: customer || undefined,
      yacht: yacht || undefined,
      owner: owner || undefined,
      tour_type: tourType || undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    },
  })
  return {
    total: res.total ?? 0,
    page: res.page ?? page,
    limit: res.limit ?? limit,
    bookings: (res.bookings ?? []).map(mapBookingRow),
  }
}

/** GET /admin/bookings/{id} — full booking record + mapping + finance + ledger + review. */
export async function getBooking(id) {
  const res = await api.get(endpoints.bookings.detail(id))
  return mapBookingDetail(res)
}

/**
 * PATCH /admin/bookings/{id} — mark reviewed and/or set the internal note.
 * The backend echoes a booking-shaped payload; we return just the review block.
 */
export async function reviewBooking(id, { reviewed, internalNotes }) {
  const res = await api.patch(endpoints.bookings.review(id), {
    json: { reviewed: Boolean(reviewed), internal_notes: internalNotes ?? '' },
  })
  return mapReview(res || {})
}
