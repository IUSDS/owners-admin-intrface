/**
 * One owner's payout history, for the owner profile.
 *
 * Uses `GET /owners/{owner_id}/payouts` (doc §10), which the API doc names as
 * the feed for exactly this screen. It sits outside `/admin/`, and its curl runs
 * under an admin token, so it is treated as admin-reachable — but the service
 * returns null on 403/404 rather than throwing, and this tab degrades to an
 * explanatory note instead of breaking the owner page. That distinction is
 * deliberate: an unconfirmed endpoint should not be able to take a working page
 * down with it.
 */
import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../../components/ui/Card.jsx'
import Table from '../../components/ui/Table.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Icon from '../../components/ui/Icon.jsx'
import PayoutStatusChip from './PayoutStatusChip.jsx'
import { STATUS } from './payoutStatus.js'
import { listOwnerPayouts } from '../../api/payouts.js'
import useAsync from '../../hooks/useAsync.js'
import { formatMoney } from '../../lib/money.js'
import { formatDate, formatDateTime } from '../../lib/format.js'

export default function OwnerPayoutsTab({ ownerId }) {
  const fetcher = useCallback(() => listOwnerPayouts(ownerId, { limit: 50, offset: 0 }), [ownerId])
  const { data, loading, error } = useAsync(fetcher, null)

  if (loading) {
    return (
      <Card>
        <div className="py-12 text-center text-text-muted text-sm">Loading payout history…</div>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <EmptyState icon="warning" title="Payout history could not be loaded" hint={error} />
      </Card>
    )
  }

  // null = the endpoint refused this caller (403/404), not "no payouts".
  if (data === null) {
    return (
      <Card>
        <EmptyState
          icon="lock"
          title="Payout history unavailable"
          hint="This owner's payout history endpoint did not accept this session. All payouts are still visible on the Payouts page."
          action={
            <Link to="/payouts" className="text-navy text-sm font-medium hover:underline">
              Go to Payouts
            </Link>
          }
        />
      </Card>
    )
  }

  const batches = data.batches ?? []
  const paidTotal = batches
    .filter((b) => b.status === STATUS.PAID)
    .reduce((sum, b) => sum + (b.netPayout ?? 0), 0)

  if (batches.length === 0) {
    return (
      <Card>
        <EmptyState
          icon="wallet"
          title="No payouts yet"
          hint="Payout batches for this owner will appear here once one has been created."
        />
      </Card>
    )
  }

  return (
    <Card>
      <div className="flex items-baseline justify-between mb-4 gap-4 flex-wrap">
        <div>
          <h3 className="text-navy font-semibold">Payout history</h3>
          <p className="text-text-muted text-xs mt-0.5">
            {data.total} batch{data.total === 1 ? '' : 'es'} on record
          </p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-navy tabular-nums">{formatMoney(paidTotal)}</div>
          <div className="text-[11px] text-text-muted">Paid, across the batches shown</div>
        </div>
      </div>

      <Table
        caption="Payout history for this owner"
        columns={[
          {
            key: 'batchNumber',
            header: 'Batch',
            render: (b) => (
              <Link to={`/payouts/${b.id}`} className="text-navy font-semibold hover:underline tabular-nums">
                {b.batchNumber || b.id}
              </Link>
            ),
          },
          {
            key: 'period',
            header: 'Period',
            render: (b) => (
              <span className="text-sm">
                {formatDate(b.fromDate)} – {formatDate(b.toDate)}
              </span>
            ),
          },
          {
            key: 'netPayout',
            header: 'Net payout',
            render: (b) => (
              <span className="tabular-nums font-semibold text-navy">
                {formatMoney(b.netPayout, { dash: true })}
              </span>
            ),
          },
          {
            key: 'status',
            header: 'Status',
            render: (b) => <PayoutStatusChip status={b.status} />,
          },
          {
            key: 'paidAt',
            header: 'Paid',
            render: (b) =>
              b.paidAt ? (
                <div className="text-xs">
                  <div>{formatDateTime(b.paidAt)}</div>
                  {b.paymentReference && (
                    <div className="text-text-muted tabular-nums">{b.paymentReference}</div>
                  )}
                </div>
              ) : (
                <span className="text-text-muted text-xs">—</span>
              ),
          },
        ]}
        rows={batches}
        empty="No payouts for this owner."
      />

      <p className="mt-4 pt-3 border-t border-divider-blue/60 text-xs text-text-muted flex items-start gap-1.5">
        <Icon name="info" size={14} className="shrink-0 mt-0.5" />
        &ldquo;Pending payout&rdquo; on the Earnings tab is computed by the owners endpoint and is not
        the sum of these batches — the two answer different questions.
      </p>
    </Card>
  )
}
