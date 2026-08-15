/**
 * The payout lifecycle, in one place.
 *
 * Every screen in this module asks the same two questions — "what state is this
 * batch in?" and "is this action legal right now?" — so both answers live here
 * rather than being re-derived per component. The rule the UI ships under: a
 * blocked action is always RENDERED and always DISABLED WITH A REASON, never
 * silently hidden. An admin who cannot find the Approve button assumes the app
 * is broken; an admin who sees it greyed out with "Only a batch in review can be
 * approved" has learned the workflow.
 *
 * Reference: OwnersApp.doc/payout_module.md §§5–7, 12, 13
 */

export const STATUS = {
  DRAFT: 'draft',
  PENDING_REVIEW: 'pending_review',
  APPROVED: 'approved',
  PAID: 'paid',
  CANCELLED: 'cancelled',
  REOPENED: 'reopened',
}

/**
 * How each status presents.
 *
 * `tone` maps to a Badge variant. Three deliberate choices:
 *  - `cancelled` is **muted**, not danger. A cancelled batch is a normal,
 *    recoverable administrative outcome (it can be reopened), not an error.
 *    Painting it red teaches admins to ignore red.
 *  - `paid` is **success** and is the only status that also reads as final.
 *  - `reopened` is **warn**, not danger — it means "back in the workflow, needs
 *    attention", which is exactly what warn says elsewhere in the app. The
 *    shared `STATUS_VARIANT` map in Badge.jsx maps REOPENED to danger for
 *    *flags*, where reopening genuinely is a problem; payouts do not reuse it.
 */
export const STATUS_META = {
  [STATUS.DRAFT]: {
    label: 'Draft',
    tone: 'muted',
    icon: 'edit',
    blurb: 'Being prepared. Bookings and adjustments can still be changed.',
  },
  [STATUS.PENDING_REVIEW]: {
    label: 'In review',
    tone: 'warn',
    icon: 'clock',
    blurb: 'Submitted and waiting for approval. Contents are frozen.',
  },
  [STATUS.APPROVED]: {
    label: 'Approved',
    tone: 'info',
    icon: 'check',
    blurb: 'Cleared for payment. The owner has not been paid yet.',
  },
  [STATUS.PAID]: {
    label: 'Paid',
    tone: 'success',
    icon: 'wallet',
    blurb: 'Payment recorded. This batch is final and cannot be changed.',
  },
  [STATUS.CANCELLED]: {
    label: 'Cancelled',
    tone: 'muted',
    icon: 'ban',
    blurb: 'Stopped before payment. It can be reopened to continue.',
  },
  [STATUS.REOPENED]: {
    label: 'Reopened',
    tone: 'warn',
    icon: 'undo',
    blurb: 'Back in the workflow after cancellation. Submit it again when ready.',
  },
}

/** Unknown statuses still render, rather than blanking the row. */
export function statusMeta(status) {
  const key = (status || '').toLowerCase()
  return (
    STATUS_META[key] || {
      label: key ? key.replace(/_/g, ' ') : 'Unknown',
      tone: 'default',
      icon: 'info',
      blurb: 'Unrecognised status returned by the server.',
    }
  )
}

/**
 * Actions, and the statuses each is legal from.
 *
 * `blocked` returns the sentence shown on the disabled control and in its
 * `title`/`aria-description`. It is written for the status the batch is
 * actually in, because "Approve is disabled" is useless and "Only a batch in
 * review can be approved — this one is still a draft" is not.
 */
export const ACTIONS = {
  addItems: {
    label: 'Add bookings',
    from: [STATUS.DRAFT, STATUS.REOPENED],
    blocked: (s) =>
      s === STATUS.PAID
        ? 'This payout is paid. Paid payouts are final and cannot be changed.'
        : s === STATUS.CANCELLED
          ? 'Reopen this payout before changing its bookings.'
          : 'Contents are frozen once a payout is submitted. Cancel and reopen it to change bookings.',
  },
  addAdjustment: {
    label: 'Add adjustment',
    from: [STATUS.DRAFT, STATUS.REOPENED],
    blocked: (s) =>
      s === STATUS.PAID
        ? 'This payout is paid. Paid payouts are final and cannot be changed.'
        : s === STATUS.CANCELLED
          ? 'Reopen this payout before adding an adjustment.'
          : 'Contents are frozen once a payout is submitted. Cancel and reopen it to adjust the amount.',
  },
  submit: {
    label: 'Submit for review',
    from: [STATUS.DRAFT, STATUS.REOPENED],
    blocked: (s) =>
      s === STATUS.PENDING_REVIEW
        ? 'This payout is already in review.'
        : s === STATUS.PAID
          ? 'This payout is paid. Paid payouts are final.'
          : s === STATUS.CANCELLED
            ? 'Reopen this payout before submitting it.'
            : 'Only a draft or reopened payout can be submitted.',
  },
  approve: {
    label: 'Approve',
    from: [STATUS.PENDING_REVIEW],
    blocked: (s) =>
      s === STATUS.APPROVED
        ? 'This payout is already approved.'
        : s === STATUS.PAID
          ? 'This payout is paid. Paid payouts are final.'
          : 'Only a payout in review can be approved — submit it first.',
  },
  markPaid: {
    label: 'Mark as paid',
    from: [STATUS.APPROVED],
    blocked: (s) =>
      s === STATUS.PAID
        ? 'This payout is already marked as paid.'
        : 'Only an approved payout can be marked as paid.',
  },
  cancel: {
    label: 'Cancel payout',
    from: [STATUS.DRAFT, STATUS.PENDING_REVIEW, STATUS.APPROVED],
    blocked: (s) =>
      s === STATUS.PAID
        ? 'This payout is paid. Paid payouts are final and cannot be cancelled.'
        : s === STATUS.CANCELLED
          ? 'This payout is already cancelled.'
          : // The documented block list is paid / cancelled / reopened (§12), and
            // reopen only ever produces `reopened` — so a batch reopened by
            // mistake has to travel forward before it can be stopped again.
            'A reopened payout cannot be cancelled directly. Submit it for review first, then cancel it.',
  },
  reopen: {
    label: 'Reopen',
    from: [STATUS.CANCELLED],
    blocked: (s) =>
      s === STATUS.PAID
        ? 'This payout is paid. Paid payouts are final and cannot be reopened.'
        : s === STATUS.REOPENED
          ? 'This payout is already reopened.'
          : 'Only a cancelled payout can be reopened.',
  },
}

/**
 * Is `action` legal from `status`? Returns `{ allowed, reason }` so callers can
 * bind both the `disabled` prop and the explanation from one call.
 */
export function actionState(action, status) {
  const spec = ACTIONS[action]
  const s = (status || '').toLowerCase()
  if (!spec) return { allowed: false, reason: 'Unknown action.' }
  if (spec.from.includes(s)) return { allowed: true, reason: '' }
  return { allowed: false, reason: spec.blocked(s) }
}

export function can(action, status) {
  return actionState(action, status).allowed
}

/** `paid` is the only state with no transition out of it. */
export function isTerminal(status) {
  return (status || '').toLowerCase() === STATUS.PAID
}

/** Can bookings and adjustments still be changed? */
export function isEditable(status) {
  return can('addItems', status)
}

/**
 * The status timeline, as the batch's own audit fields tell it.
 *
 * Only steps that actually happened get a timestamp; the rest render as
 * upcoming. Cancel/reopen are woven in at their recorded times so the history
 * of a batch that went round the loop reads in true chronological order.
 */
export function buildTimeline(batch) {
  if (!batch) return []
  const steps = [
    { key: 'created', label: 'Created', at: batch.createdAt, by: null },
    {
      key: 'submitted',
      label: 'Submitted for review',
      // No submitted_at is returned by the API (see the backend questions), so
      // this step is inferred from the batch having moved past draft.
      at: null,
      by: null,
      inferred: true,
      done: ![STATUS.DRAFT, STATUS.CANCELLED, STATUS.REOPENED].includes(batch.status),
    },
    { key: 'approved', label: 'Approved', at: batch.approvedAt, by: batch.approvedBy },
    { key: 'paid', label: 'Paid', at: batch.paidAt, by: null, note: batch.paymentReference },
  ]
  if (batch.cancelledAt || batch.status === STATUS.CANCELLED) {
    steps.push({
      key: 'cancelled',
      label: 'Cancelled',
      at: batch.cancelledAt,
      by: batch.cancelledBy,
      note: batch.cancelReason,
      tone: 'muted',
    })
  }
  if (batch.reopenedAt || batch.status === STATUS.REOPENED) {
    steps.push({
      key: 'reopened',
      label: 'Reopened',
      at: batch.reopenedAt,
      by: batch.reopenedBy,
      note: batch.reopenReason,
      tone: 'warn',
    })
  }
  return steps.map((s) => ({ ...s, done: s.done ?? Boolean(s.at) }))
}
