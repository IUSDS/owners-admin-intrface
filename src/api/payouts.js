/**
 * Payout service — prepare, review, approve and record owner payments.
 *
 * Conventions (matching owners.js / yachts.js / bookings.js / finance.js / ledger.js):
 *   - snake_case in, camelCase out
 *   - one mapper per response shape
 *   - money coerced through lib/money.js, never parsed inline
 *
 * A payout batch belongs to ONE owner and covers ONE booking date range. It is
 * the only write-heavy state machine in the app, and its terminal state (`paid`)
 * is irreversible — there is no transition out of it.
 *
 * ## Two things this module must never do
 *
 * 1. **Derive money.** `owner_owed_amount` is NOT `owner_gross − ledger_total`.
 *    In the reference payload booking 1 has `owner_gross` 3290.50 and
 *    `ledger_total` 0 yet `owner_owed_amount` 2592.50 (a 698.00 gap that equals
 *    the snapshot's `kokomo_share`), while booking 2's `owner_owed_amount`
 *    1531.2500 is *higher* than its `owner_gross` 1530.25. Both figures come
 *    from the saved finance snapshot; the client renders them and never
 *    recomputes them. See the plan's open question on this.
 * 2. **Trust a mutation's echoed batch.** The write endpoints return batches at
 *    three different levels of completeness (see `mapBatch`). Callers re-fetch
 *    `getPayoutBatch` after every mutation rather than merging a partial.
 *
 * Reference: OwnersApp.doc/payout_module.md
 */
import { api, ApiError } from './client.js'
import { endpoints } from './endpoints.js'
import { toNumber } from '../lib/money.js'

// ---------------------------------------------------------------------------
// Mappers
// ---------------------------------------------------------------------------

/**
 * One booking inside a batch.
 *
 * The owner-scoped detail endpoint (doc §11) returns a REDUCED item carrying
 * only `booking_id`, `owner_owed_amount` and `status` — no `id`, `yacht_id` or
 * `snapshot_id`. Everything here is therefore read defensively, and the UI hides
 * the snapshot/yacht links when their ids are absent rather than rendering a
 * broken href.
 *
 * `status` is `"included"` in every documented sample. Other values are possible
 * (an excluded/removed state would be the obvious pair) but none are documented,
 * so the raw string is preserved and rendered verbatim when it isn't "included".
 */
export function mapPayoutItem(i) {
  return {
    id: i.id ?? null,
    bookingId: i.booking_id ?? null,
    yachtId: i.yacht_id || null,
    snapshotId: i.snapshot_id || null,
    ledgerTotal: toNumber(i.ledger_total),
    ownerOwedAmount: toNumber(i.owner_owed_amount),
    status: (i.status || '').toLowerCase(),
    createdAt: i.created_at || null,
    raw: i,
  }
}

/**
 * One manual credit or debit against the batch.
 *
 * `adjustment_type` drives the sign: `credit` increases the payout, `debit`
 * reduces it. `amount` is always sent and returned as a POSITIVE magnitude —
 * the type carries the direction — so `signedAmount` is derived here once
 * instead of at every render site.
 *
 * No update or delete endpoint is documented for adjustments (see the plan's
 * open questions), so a mistaken adjustment is corrected by posting its
 * opposite, not by editing it.
 */
export function mapPayoutAdjustment(a) {
  const type = (a.adjustment_type || '').toLowerCase()
  const amount = toNumber(a.amount)
  return {
    id: a.id ?? null,
    adjustmentType: type, // 'credit' | 'debit'
    amount,
    signedAmount: amount == null ? null : type === 'debit' ? -amount : amount,
    reason: a.reason || '',
    createdBy: a.created_by || null,
    createdAt: a.created_at || null,
    raw: a,
  }
}

/**
 * A payout batch.
 *
 * The same object arrives at three levels of completeness, which is why every
 * field is read defensively and `items`/`adjustments` are only treated as
 * meaningful when the key is actually present:
 *
 *   - **Full** (create §1, add-items §3, detail §9) — every field, plus
 *     `items[]` and `adjustments[]`.
 *   - **Summary** (list §8, owner history §10) — no `items`/`adjustments`, but
 *     all totals and audit fields.
 *   - **Truncated** (add-adjustment §4, submit §5) — the adjustment response
 *     drops `batch_number`, `owner_id`, the dates and `items`; the submit
 *     response drops the audit fields, `items` and `adjustments`.
 *
 * `hasItems`/`hasAdjustments` record whether the arrays were actually returned,
 * so a truncated response can never be mistaken for "this batch has no items".
 */
export function mapPayoutBatch(b) {
  // A batch must at least identify itself. Guarding on `id` is what stops the
  // bare `{ "status": "success" }` envelope — which the undocumented cancel and
  // reopen responses may well be — from being mapped as a batch whose status is
  // the literal string "success". Callers treat null as "re-read the batch".
  if (!b || typeof b !== 'object' || !b.id) return null
  return {
    id: b.id ?? null,
    batchNumber: b.batch_number || null,
    ownerId: b.owner_id || null,
    fromDate: b.from_date || null,
    toDate: b.to_date || null,

    grossRevenue: toNumber(b.gross_revenue),
    totalExpenses: toNumber(b.total_expenses),
    totalAdjustments: toNumber(b.total_adjustments),
    netPayout: toNumber(b.net_payout),

    status: (b.status || '').toLowerCase(),

    approvedBy: b.approved_by || null,
    approvedAt: b.approved_at || null,
    paidAt: b.paid_at || null,
    paymentReference: b.payment_reference || null,
    cancelledBy: b.cancelled_by || null,
    cancelledAt: b.cancelled_at || null,
    cancelReason: b.cancel_reason || null,
    reopenedBy: b.reopened_by || null,
    reopenedAt: b.reopened_at || null,
    reopenReason: b.reopen_reason || null,

    createdAt: b.created_at || null,
    updatedAt: b.updated_at || null,

    hasItems: Array.isArray(b.items),
    hasAdjustments: Array.isArray(b.adjustments),
    items: (b.items ?? []).map(mapPayoutItem),
    adjustments: (b.adjustments ?? []).map(mapPayoutAdjustment),
    raw: b,
  }
}

/**
 * One candidate booking from the eligible-bookings endpoint.
 *
 * `eligible: false` rows are returned alongside eligible ones and carry a
 * `blocked_reason` explaining why (e.g. "Already included in payout batch
 * PB-XXXX"). They are rendered, not filtered out — an admin needs to see that a
 * booking was considered and rejected, otherwise a missing booking looks like a
 * bug in the date range.
 *
 * This is the only payout response that carries `yacht_name`; everywhere else
 * yachts are bare ids.
 */
export function mapEligibleBooking(b) {
  return {
    bookingId: b.booking_id ?? null,
    yachtId: b.yacht_id || null,
    yachtName: b.yacht_name || '—',
    snapshotId: b.snapshot_id || null,
    startAt: b.start_at || null,
    endAt: b.end_at || null,
    ownerGross: toNumber(b.owner_gross),
    ledgerTotal: toNumber(b.ledger_total),
    ownerOwedAmount: toNumber(b.owner_owed_amount),
    eligible: Boolean(b.eligible),
    blockedReason: b.blocked_reason || null,
    raw: b,
  }
}

/**
 * The list envelope, shared by the admin list and the owner history.
 *
 * Payouts paginate with `limit`/`offset` — NOT the `page`/`limit` the ledger
 * endpoints use. `totalPages`/`page` are derived here so list UIs can share one
 * pagination component.
 */
export function mapPayoutList(res) {
  const limit = toNumber(res?.limit) ?? 0
  const offset = toNumber(res?.offset) ?? 0
  const total = toNumber(res?.total) ?? 0
  return {
    total,
    limit,
    offset,
    page: limit > 0 ? Math.floor(offset / limit) + 1 : 1,
    totalPages: limit > 0 ? Math.max(1, Math.ceil(total / limit)) : 1,
    batches: (res?.batches ?? []).map(mapPayoutBatch),
  }
}

// ---------------------------------------------------------------------------
// Batches
// ---------------------------------------------------------------------------

/**
 * GET /admin/payouts/ — every batch, newest first as the server returns them.
 *
 * `limit`/`offset` are the only documented params. `status` and `ownerId` are
 * sent optimistically: unknown query params are ignored by the backend, and the
 * caller falls back to client-side narrowing when the server returns an
 * unfiltered set (see the plan's open question on list filters).
 */
export async function listPayoutBatches({ limit = 50, offset = 0, status, ownerId } = {}) {
  const res = await api.get(endpoints.payouts.list, {
    query: {
      limit,
      offset,
      status: status || undefined,
      owner_id: ownerId || undefined,
    },
  })
  return mapPayoutList(res)
}

/** GET /admin/payouts/{batch_id} — the full batch with items and adjustments. */
export async function getPayoutBatch(batchId) {
  const res = await api.get(endpoints.payouts.detail(batchId))
  return mapPayoutBatch(res?.batch ?? res)
}

/**
 * POST /admin/payouts/ — create an empty draft container.
 *
 * Creating a batch does NOT add bookings; it only reserves a batch number and a
 * date range. Nothing in the API deletes an abandoned empty draft, so the UI
 * only calls this at the point the admin commits to a selection (see
 * PayoutCreateWizard) and offers cancel-as-cleanup if the follow-up fails.
 *
 * Dates are plain `YYYY-MM-DD` — the value an `<input type="date">` already
 * produces, sent through unchanged.
 */
export async function createPayoutBatch({ ownerId, fromDate, toDate }) {
  const res = await api.post(endpoints.payouts.create, {
    json: { owner_id: ownerId, from_date: fromDate, to_date: toDate },
  })
  return mapPayoutBatch(res?.batch ?? res)
}

/**
 * GET /admin/payouts/{batch_id}/eligible-bookings.
 *
 * Read-only: it reports what COULD be added, using the batch's own owner and
 * date range. Bookings already sitting in another protected batch come back
 * with `eligible: false` and a `blocked_reason`.
 */
export async function getEligibleBookings(batchId) {
  const res = await api.get(endpoints.payouts.eligibleBookings(batchId))
  return {
    batchId: res?.batch_id ?? batchId,
    ownerId: res?.owner_id ?? null,
    bookings: (res?.bookings ?? []).map(mapEligibleBooking),
  }
}

/**
 * POST /admin/payouts/{batch_id}/items — add bookings to the batch.
 *
 * The response is per-booking (`{ booking_id, status, item_id }`), so a partial
 * success is a real outcome: some bookings can be accepted while others are
 * rejected in the same call. The caller must inspect `results` and surface the
 * rejects rather than assuming the whole call succeeded.
 */
export async function addPayoutItems(batchId, bookingIds) {
  const res = await api.post(endpoints.payouts.items(batchId), {
    json: { booking_ids: bookingIds },
  })
  return {
    results: (res?.results ?? []).map((r) => ({
      bookingId: r.booking_id ?? null,
      status: (r.status || '').toLowerCase(), // 'added' | anything the server reports
      itemId: r.item_id ?? null,
      reason: r.reason || r.message || null,
    })),
    batch: mapPayoutBatch(res?.batch),
  }
}

/**
 * POST /admin/payouts/{batch_id}/adjustments — a manual credit or debit.
 *
 * `amount` is a positive magnitude; `adjustment_type` carries the direction.
 * The echoed batch is truncated (no `batch_number`, `owner_id`, dates or
 * `items`), so callers re-fetch rather than merging it.
 */
export async function addPayoutAdjustment(batchId, { adjustmentType, amount, reason }) {
  const res = await api.post(endpoints.payouts.adjustments(batchId), {
    json: {
      adjustment_type: adjustmentType,
      amount: Number(amount),
      reason,
    },
  })
  return mapPayoutBatch(res?.batch ?? res)
}

// ---------------------------------------------------------------------------
// Lifecycle transitions
// ---------------------------------------------------------------------------

/** POST …/submit — draft | reopened → pending_review. */
export async function submitPayoutBatch(batchId) {
  const res = await api.post(endpoints.payouts.submit(batchId))
  return mapPayoutBatch(res?.batch ?? res)
}

/** POST …/approve — pending_review → approved. Records approved_by/approved_at. */
export async function approvePayoutBatch(batchId) {
  const res = await api.post(endpoints.payouts.approve(batchId))
  return mapPayoutBatch(res?.batch ?? res)
}

/**
 * POST …/mark-paid — approved → paid. IRREVERSIBLE.
 *
 * `payment_reference` is free text: a bank/ACH reference, a transaction id, or
 * an accounting-system reference. There is no unpaid transition, so the UI
 * treats this as the one genuinely destructive action in the module.
 */
export async function markPayoutPaid(batchId, paymentReference) {
  const res = await api.post(endpoints.payouts.markPaid(batchId), {
    json: { payment_reference: paymentReference },
  })
  return mapPayoutBatch(res?.batch ?? res)
}

/**
 * Cancel and reopen are the only two endpoints the API doc never actually
 * executed: it says so itself and tells the reader to check Swagger for whether
 * the body field is `reason` or `cancel_reason`/`reopen_reason` (doc §12, §13).
 *
 * Rather than guess on a destructive action, the request is attempted with both
 * keys — extra keys are ignored by a default Pydantic model — and, only if that
 * 422s (a model configured to forbid extras), retried with each key alone. The
 * cascade is at most three requests and only ever on the failure path.
 *
 * Delete this helper and inline the correct single key once the backend answers.
 */
async function postWithReasonFallback(path, reason, specificKey) {
  const bodies = [
    { reason, [specificKey]: reason },
    { [specificKey]: reason },
    { reason },
  ]
  let lastErr
  for (const json of bodies) {
    try {
      return await api.post(path, { json })
    } catch (err) {
      // Only a body-validation failure is worth retrying with a different shape.
      if (!(err instanceof ApiError) || err.status !== 422) throw err
      lastErr = err
    }
  }
  throw lastErr
}

/**
 * POST …/cancel — draft | pending_review | approved → cancelled.
 *
 * Returns null when the response carries no batch object, which is a real
 * possibility here (the response shape is undocumented). Callers re-read the
 * batch rather than assuming the transition's outcome.
 */
export async function cancelPayoutBatch(batchId, reason) {
  const res = await postWithReasonFallback(endpoints.payouts.cancel(batchId), reason, 'cancel_reason')
  return mapPayoutBatch(res?.batch ?? res)
}

/** POST …/reopen — cancelled → reopened. Same undocumented body and response. */
export async function reopenPayoutBatch(batchId, reason) {
  const res = await postWithReasonFallback(endpoints.payouts.reopen(batchId), reason, 'reopen_reason')
  return mapPayoutBatch(res?.batch ?? res)
}

// ---------------------------------------------------------------------------
// Owner-scoped history
// ---------------------------------------------------------------------------

/**
 * GET /owners/{owner_id}/payouts — one owner's payout history.
 *
 * Not under `/admin/`, but documented as the feed for the admin owner profile
 * (doc §10). Returns null on 403/404 so the owner page can degrade to "payout
 * history unavailable" instead of failing the whole page — this is the one
 * payout endpoint whose admin reachability is unconfirmed.
 */
export async function listOwnerPayouts(ownerId, { limit = 50, offset = 0 } = {}) {
  try {
    const res = await api.get(endpoints.payouts.ownerBatches(ownerId), {
      query: { limit, offset },
    })
    return { ...mapPayoutList(res), ownerId: res?.owner_id ?? ownerId }
  } catch (err) {
    if (err instanceof ApiError && (err.status === 403 || err.status === 404)) return null
    throw err
  }
}

/**
 * GET /owners/{owner_id}/payouts/{batch_id} — one owner's single payout.
 *
 * Returns a REDUCED item shape (no ids beyond `booking_id`) and reduced
 * adjustments. The admin detail page uses `getPayoutBatch` instead; this exists
 * for the owner-scoped view and for verifying the ownership guard.
 */
export async function getOwnerPayout(ownerId, batchId) {
  const res = await api.get(endpoints.payouts.ownerBatch(ownerId, batchId))
  return mapPayoutBatch(res?.batch ?? res)
}
