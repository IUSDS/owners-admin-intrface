/**
 * Expense-ledger + finance-snapshot service.
 *
 * Conventions (matching owners.js / yachts.js / bookings.js / finance.js):
 *   - snake_case in, camelCase out
 *   - one mapper per response shape
 *   - money coerced through lib/money.js, never parsed inline
 *
 * The ledger is the money history for a booking: every addition or deduction is
 * its own row. A `debit` reduces what the owner is owed, a `credit` increases
 * it. Wrong rows are *voided*, never deleted, so the history stays complete.
 *
 * Reference: OwnersApp.doc/ledgersAndSnapshot_module.md
 * Open questions: OwnersApp.doc/backend_open_questions.md · answered: questions.md
 */
import { api, ApiError } from './client.js'
import { endpoints } from './endpoints.js'
import { toNumber } from '../lib/money.js'

// ---------------------------------------------------------------------------
// Mappers
// ---------------------------------------------------------------------------

/**
 * One ledger row.
 *
 * `category` and `expenseItem` are free text, not enums — the sample data has
 * both "Incidental" and "Incidentals" — so the raw strings are preserved
 * verbatim for display and for round-tripping through the PUT.
 *
 * `markUpPercentage` is genuinely nullable (null on system rows, "0.00" on
 * admin rows), so it stays null rather than being coerced to 0: "no markup
 * recorded" and "a markup of zero" are different statements.
 *
 * `oldValue`/`newValue`/`deltaAmount` are the backend's answer to "which way
 * did this move?" (plan Q16): they track the underlying field's before/after,
 * independent of `entryType` — a positive `deltaAmount` means the tracked
 * field rose, a negative means it fell. `entryType` + `chargeableCost` remain
 * the source of truth for the ledger's dollar effect on the owner (confirmed
 * unchanged); these three are additional provenance, present on
 * system-generated delta rows and absent on plain manual entries.
 */
export function mapLedgerEntry(e) {
  return {
    id: e.id,
    bookingId: e.booking_id ?? null,
    yachtId: e.yacht_id || null,
    ownerId: e.owner_id || null,
    entryType: (e.entry_type || '').toLowerCase(), // 'debit' | 'credit'
    expenseItem: e.expense_item || '—',
    category: e.category || '—',
    srqCost: toNumber(e.srq_cost),
    markUpPercentage: toNumber(e.mark_up_percentage),
    chargeableCost: toNumber(e.chargeable_cost),
    oldValue: toNumber(e.old_value),
    newValue: toNumber(e.new_value),
    deltaAmount: toNumber(e.delta_amount),
    expenseDate: e.expense_date || null,
    source: (e.source || '').toLowerCase(), // 'system' | 'admin'
    createdBy: e.created_by || null,
    status: (e.status || 'active').toLowerCase(), // 'active' | 'voided'
    createdAt: e.created_at || null,
    raw: e,
  }
}

/**
 * The list envelope.
 *
 * `totalEntries` / `totalChargeableCost` describe the whole filtered set (not
 * just the returned page) — confirmed by the backend team alongside real
 * pagination. `page`/`limit`/`totalPages` are read defensively so a response
 * from before pagination shipped still maps to a single full page.
 */
export function mapLedgerList(res) {
  const limit = toNumber(res?.limit)
  const totalEntries = toNumber(res?.total_entries) ?? 0
  return {
    totalEntries,
    totalChargeableCost: toNumber(res?.total_chargeable_cost) ?? 0,
    page: toNumber(res?.page) ?? 1,
    limit,
    totalPages: toNumber(res?.total_pages) ?? (limit ? Math.max(1, Math.ceil(totalEntries / limit)) : 1),
    entries: (res?.entries ?? []).map(mapLedgerEntry),
  }
}

/**
 * One side of a snapshot — the saved finance result at a point in time.
 *
 * `booking_row` is deliberately *not* flattened into this shape: it duplicates
 * the booking payload the detail page already renders, and it carries its own
 * `raw` copy of itself. It is kept whole for the collapsed provenance panel.
 */
export function mapSnapshotSide(s) {
  if (!s) return null
  return {
    bookingId: s.booking_id ?? null,
    bookingKey: s.booking_key ?? null,
    bookingSource: s.booking_source || '',
    yachtId: s.yacht_id || null,
    yachtName: s.yacht_name || '—',
    ownerId: s.owner_id || null,

    startAt: s.start_at || null,
    endAt: s.end_at || null,
    hours: toNumber(s.hours),

    baseRate: toNumber(s.base_rate),
    discountAmount: toNumber(s.discount_amount),
    netBaseRate: toNumber(s.net_base_rate),
    processingFee: toNumber(s.processing_fee),
    staffCost: toNumber(s.staff_cost),
    incidentals: toNumber(s.incidentals),
    fuelCost: toNumber(s.fuel_cost),
    marinaCommonsCharge: toNumber(s.marina_commons_charge),
    otherAdjustments: toNumber(s.other_adjustments),
    kokomoShare: toNumber(s.kokomo_share),
    ownerGross: toNumber(s.owner_gross),
    totalExpenses: toNumber(s.total_expenses),
    totalOwedToOwner: toNumber(s.total_owed_to_owner),

    requiresAdminFlag: Boolean(s.requires_admin_flag),
    adminMessage: s.admin_message || null,
    ownerMappingMissing: Boolean(s.owner_mapping_missing),
    ownerMappingMessage: s.owner_mapping_message || null,

    bookingRow: s.booking_row || null,
    pricingRow: s.pricing_row || null,
    raw: s,
  }
}

/** One entry of `changed_fields[]`: what a recompute moved. */
export function mapChangedField(c) {
  const previous = toNumber(c.previous_value)
  const current = toNumber(c.current_value)
  return {
    field: c.field,
    previousValue: previous,
    currentValue: current,
    previousRaw: c.previous_value,
    currentRaw: c.current_value,
    // Null when either side isn't numeric — some fields may be strings/flags.
    delta: previous != null && current != null ? current - previous : null,
  }
}

/**
 * GET /admin/bookings/{id}/snapshot.
 *
 * `ledgerImpact` is undocumented in shape and was empty in the reference
 * payload even though three fields had changed, so it is passed through
 * untouched and rendered defensively (plan Q15).
 */
export function mapSnapshot(res) {
  return {
    bookingId: res?.booking_id ?? null,
    bookingKey: res?.booking_key ?? null,
    bookingSource: res?.booking_source || '',
    yachtId: res?.yacht_id || null,
    yachtName: res?.yacht_name || '—',
    ownerId: res?.owner_id || null,
    ownerName: res?.owner_name || null,

    current: mapSnapshotSide(res?.current_snapshot),
    previous: mapSnapshotSide(res?.previous_snapshot),

    currentHash: res?.current_snapshot_hash || null,
    previousHash: res?.previous_snapshot_hash || null,
    isFirstSnapshot: Boolean(res?.is_first_snapshot),
    changedFields: (res?.changed_fields ?? []).map(mapChangedField),

    lastSeenAt: res?.last_seen_at || null,
    lastRecomputedAt: res?.last_recomputed_at || null,
    ledgerImpact: res?.ledger_impact ?? [],
    raw: res,
  }
}

// ---------------------------------------------------------------------------
// Ledger entries
// ---------------------------------------------------------------------------

/**
 * GET /admin/expense-ledger/entries.
 *
 * Confirmed by the backend team: `source` (admin|system) is a real filter, the
 * endpoint paginates via `page`/`limit`, and the other params here (already
 * assumed by analogy with `yacht_id`) all still work. `category` is
 * deliberately NOT sent — it's free text with inconsistent spellings
 * ("Incidental" vs "Incidentals"), and the UI groups those client-side for its
 * facet chips; an exact-match server filter would only catch one spelling.
 * `bookingId` is also kept client-side (see LedgerEntriesTab) so the live
 * prefix-filter behaves the same whether or not the server does exact match.
 */
export async function listLedgerEntries({
  yachtId,
  bookingId,
  ownerId,
  status,
  entryType,
  source,
  dateFrom,
  dateTo,
  page,
  limit,
} = {}) {
  const res = await api.get(endpoints.ledger.entries, {
    query: {
      yacht_id: yachtId || undefined,
      booking_id: bookingId || undefined,
      owner_id: ownerId || undefined,
      status: status || undefined,
      entry_type: entryType || undefined,
      source: source || undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      page: page || undefined,
      limit: limit || undefined,
    },
  })
  return mapLedgerList(res)
}

/**
 * POST /admin/expense-ledger/entries — a new manual entry for a booking.
 *
 * `owner_id` is intentionally never sent: the server resolves it from the
 * booking, and the sample response returns one that wasn't in the request.
 *
 * Confirmed by the backend team: `chargeable_cost` is stored exactly as sent —
 * the server does NOT derive it from `srq_cost` × `mark_up_percentage` (those
 * two are informational only). `expense_date` is optional (defaults to the
 * current UTC time when omitted) and must be a real date — plain `YYYY-MM-DD`,
 * or ISO 8601 with a `Z`/offset; anything else now 422s.
 */
export async function createLedgerEntry({
  bookingId,
  yachtId,
  entryType,
  expenseItem,
  category,
  srqCost,
  markUpPercentage,
  chargeableCost,
  expenseDate,
}) {
  const res = await api.post(endpoints.ledger.entries, {
    json: {
      booking_id: bookingId,
      yacht_id: yachtId,
      entry_type: entryType,
      expense_item: expenseItem,
      category,
      srq_cost: Number(srqCost),
      mark_up_percentage: Number(markUpPercentage ?? 0),
      chargeable_cost: Number(chargeableCost),
      expense_date: expenseDate || undefined,
    },
  })
  return mapLedgerEntry(res?.entry ?? res)
}

/**
 * PUT /admin/expense-ledger/entries/{id}.
 * The documented body carries neither booking_id nor yacht_id — an entry can't
 * be moved between bookings, only corrected in place.
 */
export async function updateLedgerEntry(id, {
  entryType,
  expenseItem,
  category,
  srqCost,
  markUpPercentage,
  chargeableCost,
  expenseDate,
}) {
  const res = await api.put(endpoints.ledger.entry(id), {
    json: {
      entry_type: entryType,
      expense_item: expenseItem,
      category,
      srq_cost: Number(srqCost),
      mark_up_percentage: Number(markUpPercentage ?? 0),
      chargeable_cost: Number(chargeableCost),
      expense_date: expenseDate || undefined,
    },
  })
  return mapLedgerEntry(res?.entry ?? res)
}

/**
 * Void an entry — the soft delete. The row stays for history; finance
 * calculations ignore it.
 *
 * The doc's heading said PATCH but its curl said POST (plan Q21); confirmed
 * with the backend team that only POST is registered — PATCH 405s. System-
 * source entries reject this outright (confirmed read-only, plan Q20); the UI
 * only offers the void action on admin-source rows.
 */
export async function voidLedgerEntry(id) {
  const res = await api.post(endpoints.ledger.voidEntry(id))
  return mapLedgerEntry(res?.entry ?? res)
}

// ---------------------------------------------------------------------------
// Snapshots
// ---------------------------------------------------------------------------

/**
 * GET /admin/bookings/{id}/snapshot — current vs previous finance result.
 * Returns null on 404 so the UI can show "no snapshot yet" rather than an error.
 */
export async function getBookingSnapshot(bookingId) {
  try {
    return mapSnapshot(await api.get(endpoints.ledger.bookingSnapshot(bookingId)))
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null
    throw err
  }
}
