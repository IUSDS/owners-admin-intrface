/**
 * /payouts/:batchId — one payout batch, and every action legal against it.
 *
 * Design rules specific to this screen:
 *
 *  - **Actions are never hidden, only disabled with a reason.** An admin who
 *    cannot find Approve assumes the app is broken; one who sees it greyed out
 *    saying "submit it first" has learned the workflow. See payoutStatus.js.
 *  - **Every mutation re-reads the batch.** The write endpoints echo batches at
 *    three different levels of completeness, and two of them (cancel, reopen)
 *    have no documented response at all. Merging those would show stale or
 *    invented state on a money screen.
 *  - **Mark-paid is the one irreversible action** and is the only one behind a
 *    typed gate, which also requires the payment reference to be filled in.
 *  - **A stale batch is called out, not silently rendered.** Amounts are frozen
 *    from the finance snapshots at the time bookings were added; a later
 *    recompute does not update them. There is no server-side staleness flag, so
 *    the banner states the risk rather than claiming to detect it.
 */
import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import Table from '../../components/ui/Table.jsx'
import Badge from '../../components/ui/Badge.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import CopyButton from '../../components/ui/CopyButton.jsx'
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx'
import { Input, Textarea } from '../../components/ui/Input.jsx'
import PayoutStatusChip from './PayoutStatusChip.jsx'
import PayoutMoneyLines from './PayoutMoneyLines.jsx'
import PayoutTimeline from './PayoutTimeline.jsx'
import PayoutAdjustmentModal from './PayoutAdjustmentModal.jsx'
import { ACTIONS, STATUS, actionState, isTerminal, statusMeta } from './payoutStatus.js'
import {
  addPayoutAdjustment,
  approvePayoutBatch,
  cancelPayoutBatch,
  getPayoutBatch,
  markPayoutPaid,
  reopenPayoutBatch,
  submitPayoutBatch,
} from '../../api/payouts.js'
import useAsync from '../../hooks/useAsync.js'
import useOwnerDirectory from '../../hooks/useOwnerDirectory.js'
import { useToast } from '../../components/ui/Toast.jsx'
import { formatMoney } from '../../lib/money.js'
import { formatDate, formatDateTime } from '../../lib/format.js'

/** An action button that explains itself when it cannot be used. */
function ActionButton({ action, status, onClick, variant = 'secondary', icon }) {
  const { allowed, reason } = actionState(action, status)
  return (
    <Button
      variant={variant}
      onClick={allowed ? onClick : undefined}
      disabledReason={allowed ? '' : reason}
    >
      {icon && <Icon name={icon} size={16} />}
      {ACTIONS[action].label}
    </Button>
  )
}

export default function PayoutDetailPage() {
  const { batchId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { resolve: resolveOwner } = useOwnerDirectory()

  const fetcher = useCallback(() => getPayoutBatch(batchId), [batchId])
  const { data: batch, loading, error, reload } = useAsync(fetcher, null)

  const [dialog, setDialog] = useState(null) // 'submit'|'approve'|'markPaid'|'cancel'|'reopen'|'adjust'
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [reference, setReference] = useState('')
  const [reason, setReason] = useState('')

  const owner = resolveOwner(batch?.ownerId)

  function openDialog(name) {
    setActionError('')
    setReference('')
    setReason('')
    setDialog(name)
  }

  /**
   * Runs a transition, then re-reads the batch. `run` may return a batch, but
   * it is used only to report what happened — never to replace page state.
   */
  async function runAction(run, successTitle, successBody) {
    setBusy(true)
    setActionError('')
    try {
      await run()
      setDialog(null)
      toast.success(successTitle, successBody)
      reload()
    } catch (err) {
      setActionError(err?.message || 'The action could not be completed.')
      // A 409 usually means someone else moved this batch on. Re-read so the
      // page stops offering an action that is no longer legal.
      if (err?.status === 409) reload()
    } finally {
      setBusy(false)
    }
  }

  const items = useMemo(() => batch?.items ?? [], [batch])
  const itemsTotal = useMemo(
    () => items.reduce((sum, i) => sum + (i.ownerOwedAmount ?? 0), 0),
    [items]
  )
  // Compares two SERVER figures against each other. Not a derivation of either.
  const itemsMismatch =
    batch?.hasItems && batch.grossRevenue != null && Math.abs(itemsTotal - batch.grossRevenue) > 0.005

  if (loading && !batch) {
    return <div className="py-20 text-center text-text-muted text-sm">Loading payout…</div>
  }

  if (error && !batch) {
    return (
      <div>
        <PageHeader title="Payout" breadcrumbs={[{ label: 'Payouts', to: '/payouts' }, { label: 'Not found' }]} />
        <Card>
          <EmptyState
            icon="warning"
            title="This payout could not be loaded"
            hint={error}
            action={<Button onClick={() => navigate('/payouts')}>Back to payouts</Button>}
          />
        </Card>
      </div>
    )
  }

  if (!batch) return null

  const meta = statusMeta(batch.status)
  const terminal = isTerminal(batch.status)

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Payouts', to: '/payouts' }, { label: batch.batchNumber || 'Batch' }]}
        title={batch.batchNumber || 'Payout batch'}
        subtitle={meta.blurb}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" onClick={reload} disabled={loading}>
              <Icon name="refresh" size={16} className={loading ? 'animate-spin' : ''} /> Refresh
            </Button>
            <ActionButton action="submit" status={batch.status} onClick={() => openDialog('submit')} icon="send" />
            <ActionButton
              action="approve"
              status={batch.status}
              onClick={() => openDialog('approve')}
              icon="check"
            />
            <ActionButton
              action="markPaid"
              status={batch.status}
              onClick={() => openDialog('markPaid')}
              variant="primary"
              icon="wallet"
            />
          </div>
        }
      />

      {terminal && (
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl px-4 py-3 bg-status-available/10">
          <Icon name="lock" size={18} className="shrink-0 mt-0.5 text-status-available" />
          <div className="text-sm text-text-slate">
            <strong className="text-navy">This payout is final.</strong> It was paid on{' '}
            {formatDateTime(batch.paidAt)}
            {batch.paymentReference && (
              <>
                {' '}
                with reference <span className="tabular-nums">{batch.paymentReference}</span>
              </>
            )}
            . A paid payout cannot be edited, cancelled, reopened or marked unpaid.
          </div>
        </div>
      )}

      {batch.status === STATUS.CANCELLED && (
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl px-4 py-3 bg-shell">
          <Icon name="ban" size={18} className="shrink-0 mt-0.5 text-text-muted" />
          <div className="text-sm text-text-slate">
            <strong className="text-navy">Cancelled</strong>
            {batch.cancelledBy && <> by {batch.cancelledBy}</>}
            {batch.cancelledAt && <> on {formatDateTime(batch.cancelledAt)}</>}.
            {batch.cancelReason ? ` ${batch.cancelReason}` : ''} Reopen it to continue, or leave it
            as a record.
          </div>
        </div>
      )}

      {batch.status === STATUS.REOPENED && (
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl px-4 py-3 bg-status-trip/10">
          <Icon name="undo" size={18} className="shrink-0 mt-0.5 text-status-trip" />
          <div className="text-sm text-text-slate">
            <strong className="text-navy">Reopened</strong>
            {batch.reopenedBy && <> by {batch.reopenedBy}</>}
            {batch.reopenedAt && <> on {formatDateTime(batch.reopenedAt)}</>}.
            {batch.reopenReason ? ` ${batch.reopenReason}` : ''} A reopened payout cannot be
            cancelled directly — submit it for review first if you need to stop it again.
          </div>
        </div>
      )}

      {!terminal && batch.status !== STATUS.CANCELLED && (
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl px-4 py-3 bg-card-tint">
          <Icon name="info" size={18} className="shrink-0 mt-0.5 text-navy" />
          <div className="text-sm text-text-slate">
            Booking amounts here are frozen from each booking&rsquo;s finance snapshot at the time it
            was added. Running a finance recompute afterwards does <strong>not</strong> update them,
            and the API exposes no staleness flag — if finance settings have changed since{' '}
            {formatDate(batch.createdAt)}, check a booking&rsquo;s snapshot before approving.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader
              title="Payout summary"
              subtitle={`Bookings dated ${formatDate(batch.fromDate)} – ${formatDate(batch.toDate)}`}
              action={<PayoutStatusChip status={batch.status} />}
            />
            <PayoutMoneyLines batch={batch} />
          </Card>

          <Card>
            <CardHeader
              title={`Bookings${batch.hasItems ? ` (${items.length})` : ''}`}
              subtitle="Each amount is the owner-owed figure from that booking's finance snapshot."
              action={
                <ActionButton
                  action="addItems"
                  status={batch.status}
                  onClick={() =>
                    toast.info(
                      'Add bookings from the payout list',
                      'The API adds bookings only at creation time — build a new payout for anything missing.'
                    )
                  }
                  icon="plus"
                />
              }
            />

            {itemsMismatch && (
              <div role="alert" className="mb-3 rounded-xl px-3 py-2 bg-status-trip/10 text-sm text-text-slate">
                These bookings total {formatMoney(itemsTotal)}, but the batch reports a gross revenue
                of {formatMoney(batch.grossRevenue)}. The batch figure is authoritative — raise the
                difference with the backend team.
              </div>
            )}

            {items.length === 0 ? (
              <EmptyState
                icon="calendar"
                title="No bookings in this payout"
                hint="An empty payout pays nothing. Cancel it, or build a new one covering the right dates."
              />
            ) : (
              <Table
                caption="Bookings included in this payout"
                columns={[
                  {
                    key: 'bookingId',
                    header: 'Booking',
                    render: (i) => (
                      <div className="flex items-center gap-1.5">
                        <span className="tabular-nums text-navy truncate max-w-[16rem]" title={i.bookingId}>
                          {i.bookingId}
                        </span>
                        <CopyButton value={i.bookingId} label="" what="Booking ID" />
                      </div>
                    ),
                  },
                  {
                    key: 'ledgerTotal',
                    header: 'Ledger',
                    render: (i) => (
                      <span className="tabular-nums text-text-muted">
                        {formatMoney(i.ledgerTotal, { dash: true })}
                      </span>
                    ),
                  },
                  {
                    key: 'ownerOwedAmount',
                    header: 'Owner owed',
                    render: (i) => (
                      <span className="tabular-nums font-semibold text-navy">
                        {formatMoney(i.ownerOwedAmount, { dash: true })}
                      </span>
                    ),
                  },
                  {
                    key: 'status',
                    header: 'Status',
                    render: (i) =>
                      i.status && i.status !== 'included' ? (
                        <Badge variant="warn">{i.status}</Badge>
                      ) : (
                        <Badge variant="muted">Included</Badge>
                      ),
                  },
                  {
                    key: 'links',
                    header: 'Audit',
                    render: (i) => (
                      <div className="flex items-center gap-3 text-xs">
                        <Link to={`/ledger/snapshots/${encodeURIComponent(i.bookingId)}`} className="text-navy hover:underline">
                          Snapshot
                        </Link>
                        <Link
                          to={`/ledger/entries?booking_id=${encodeURIComponent(i.bookingId)}`}
                          className="text-navy hover:underline"
                        >
                          Ledger
                        </Link>
                      </div>
                    ),
                  },
                ]}
                rows={items.map((i) => ({ ...i, id: i.id ?? i.bookingId }))}
              />
            )}
          </Card>

          <Card>
            <CardHeader
              title={`Adjustments${batch.hasAdjustments ? ` (${batch.adjustments.length})` : ''}`}
              subtitle="Manual credits and debits applied on top of the bookings."
              action={
                <ActionButton
                  action="addAdjustment"
                  status={batch.status}
                  onClick={() => openDialog('adjust')}
                  icon="plus"
                />
              }
            />

            {batch.adjustments.length === 0 ? (
              <p className="text-sm text-text-muted py-6 text-center">
                No adjustments. The payout is the sum of its bookings.
              </p>
            ) : (
              <ul className="divide-y divide-divider-blue/40">
                {batch.adjustments.map((a, idx) => (
                  <li key={a.id ?? idx} className="py-3 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge variant={a.adjustmentType === 'credit' ? 'success' : 'danger'}>
                          <Icon name={a.adjustmentType === 'credit' ? 'plus' : 'minus'} size={11} />
                          {a.adjustmentType || 'unknown'}
                        </Badge>
                      </div>
                      <p className="text-sm text-text-slate mt-1 break-words">{a.reason || '—'}</p>
                      <p className="text-xs text-text-muted mt-0.5">
                        {a.createdBy || 'Unknown'}
                        {a.createdAt && <> · {formatDateTime(a.createdAt)}</>}
                      </p>
                    </div>
                    <span
                      className={[
                        'tabular-nums font-semibold shrink-0',
                        a.adjustmentType === 'credit' ? 'text-status-available' : 'text-status-offline',
                      ].join(' ')}
                    >
                      {a.adjustmentType === 'credit' ? '+' : '−'}
                      {formatMoney(a.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Owner" />
            {owner.known ? (
              <Link to={`/owners/${batch.ownerId}`} className="text-navy font-semibold hover:underline">
                {owner.name}
              </Link>
            ) : (
              <div className="text-sm text-text-muted">
                <div className="tabular-nums break-all">{batch.ownerId || '—'}</div>
                <p className="mt-1 text-xs">
                  Not in the loaded owner list — the payout API returns ids without names.
                </p>
              </div>
            )}
            {/* The earnings report for exactly this batch's booking window —
                the independent view of where these figures came from. */}
            {batch.ownerId && (
              <Link
                to={`/reports/${batch.ownerId}/earnings?start=${batch.fromDate ?? ''}&end=${batch.toDate ?? ''}`}
                className="mt-2 inline-flex items-center gap-1.5 text-xs text-link hover:underline"
              >
                <Icon name="chart" size={13} />
                Earnings report for {formatDate(batch.fromDate)} – {formatDate(batch.toDate)}
              </Link>
            )}

            <div className="mt-3 flex items-center gap-1.5 text-xs text-text-muted">
              <span className="tabular-nums break-all">{batch.id}</span>
              <CopyButton value={batch.id} label="" what="Batch ID" />
            </div>
          </Card>

          <Card>
            <CardHeader title="History" />
            <PayoutTimeline batch={batch} />
          </Card>

          <Card>
            <CardHeader title="Stop or restart" subtitle="Available before payment only." />
            <div className="flex flex-col gap-2">
              <ActionButton
                action="cancel"
                status={batch.status}
                onClick={() => openDialog('cancel')}
                variant="danger"
                icon="ban"
              />
              <ActionButton
                action="reopen"
                status={batch.status}
                onClick={() => openDialog('reopen')}
                icon="undo"
              />
            </div>
          </Card>
        </div>
      </div>

      {/* ---------------------------------------------------------------- */}

      <ConfirmDialog
        open={dialog === 'submit'}
        onClose={() => setDialog(null)}
        onConfirm={() =>
          runAction(() => submitPayoutBatch(batch.id), 'Submitted for review', batch.batchNumber || '')
        }
        title="Submit this payout for review?"
        message={`${formatMoney(batch.netPayout)} across ${items.length} booking${items.length === 1 ? '' : 's'}. Once submitted, bookings and adjustments are frozen until it is approved or cancelled.`}
        confirmLabel="Submit for review"
        busy={busy}
        error={actionError}
      >
        {items.length === 0 && (
          <p className="text-sm text-status-trip">
            This payout contains no bookings and would pay {formatMoney(batch.netPayout)}. Check this
            is what you intend.
          </p>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === 'approve'}
        onClose={() => setDialog(null)}
        onConfirm={() =>
          runAction(() => approvePayoutBatch(batch.id), 'Payout approved', batch.batchNumber || '')
        }
        title="Approve this payout?"
        message={`Approving clears ${formatMoney(batch.netPayout)} for payment to ${owner.known ? owner.name : 'this owner'}. It does not send any money — you record the payment separately.`}
        confirmLabel="Approve"
        busy={busy}
        error={actionError}
      />

      <ConfirmDialog
        open={dialog === 'markPaid'}
        onClose={() => setDialog(null)}
        onConfirm={() =>
          runAction(
            () => markPayoutPaid(batch.id, reference.trim()),
            'Payout marked as paid',
            `${batch.batchNumber || ''} · ${reference.trim()}`
          )
        }
        title="Record this payment?"
        variant="typed"
        confirmPhrase={batch.batchNumber || 'PAID'}
        phraseHint="Type this payout's batch number to continue"
        message={`This records that ${formatMoney(batch.netPayout)} has been paid to ${owner.known ? owner.name : 'this owner'}. It is permanent — a paid payout cannot be edited, cancelled, reopened or marked unpaid.`}
        confirmLabel="Mark as paid"
        confirmDisabled={reference.trim().length < 3}
        confirmDisabledReason="Enter the payment reference before recording this payment."
        busy={busy}
        error={actionError}
      >
        <Input
          label="Payment reference"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="Bank transfer, ACH or transaction reference"
          autoComplete="off"
        />
        <p className="text-xs text-text-muted">
          The reference cannot be corrected afterwards — there is no endpoint to change it.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === 'cancel'}
        onClose={() => setDialog(null)}
        onConfirm={() =>
          runAction(
            () => cancelPayoutBatch(batch.id, reason.trim()),
            'Payout cancelled',
            batch.batchNumber || ''
          )
        }
        title="Cancel this payout?"
        variant="danger"
        message="Cancelling stops the payout before payment. It can be reopened afterwards, but a reopened payout cannot be cancelled again without being submitted for review first."
        confirmLabel="Cancel payout"
        cancelLabel="Keep it"
        confirmDisabled={reason.trim().length < 3}
        confirmDisabledReason="Give a reason — it is the only record of why this payout was stopped."
        busy={busy}
        error={actionError}
      >
        <Textarea
          label="Reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Why is this payout being cancelled?"
        />
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === 'reopen'}
        onClose={() => setDialog(null)}
        onConfirm={() =>
          runAction(
            () => reopenPayoutBatch(batch.id, reason.trim()),
            'Payout reopened',
            batch.batchNumber || ''
          )
        }
        title="Reopen this payout?"
        message="Reopening puts this payout back into the workflow so it can be submitted again. Note that a reopened payout cannot be cancelled directly — it must be submitted for review first."
        confirmLabel="Reopen"
        confirmDisabled={reason.trim().length < 3}
        confirmDisabledReason="Give a reason so the history explains why this was reopened."
        busy={busy}
        error={actionError}
      >
        <Textarea
          label="Reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Why is this payout being reopened?"
        />
      </ConfirmDialog>

      <PayoutAdjustmentModal
        open={dialog === 'adjust'}
        onClose={() => setDialog(null)}
        batch={batch}
        busy={busy}
        error={actionError}
        onSubmit={(payload) =>
          runAction(
            () => addPayoutAdjustment(batch.id, payload),
            'Adjustment added',
            `${payload.adjustmentType} ${formatMoney(payload.amount)}`
          )
        }
      />
    </div>
  )
}
