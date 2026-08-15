/**
 * /payouts — every payout batch in the system.
 *
 * Filters live in the URL so a filtered view is a shareable link and survives a
 * refresh, matching the ledger module. The status and owner filters are sent to
 * the server optimistically and verified against what comes back: the API doc
 * documents only `limit`/`offset` (doc §8), so if the server ignores them the
 * page narrows the loaded set client-side and says so rather than silently
 * showing unfiltered rows under a filter chip.
 */
import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card } from '../../components/ui/Card.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import Table from '../../components/ui/Table.jsx'
import StatCard from '../../components/ui/StatCard.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { Dropdown } from '../../components/ui/Dropdown.jsx'
import { Input } from '../../components/ui/Input.jsx'
import PayoutStatusChip from './PayoutStatusChip.jsx'
import PayoutCreateWizard from './PayoutCreateWizard.jsx'
import { STATUS, STATUS_META } from './payoutStatus.js'
import { listPayoutBatches } from '../../api/payouts.js'
import useAsync from '../../hooks/useAsync.js'
import useOwnerDirectory from '../../hooks/useOwnerDirectory.js'
import { formatMoney } from '../../lib/money.js'
import { formatDate, formatDateTime } from '../../lib/format.js'

const PAGE_SIZE = 25

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  ...Object.entries(STATUS_META).map(([value, meta]) => ({ value, label: meta.label })),
]

export default function PayoutsListPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [wizardOpen, setWizardOpen] = useState(false)

  const status = params.get('status') || ''
  const search = params.get('q') || ''
  const offset = Number(params.get('offset') || 0)

  const { resolve: resolveOwner } = useOwnerDirectory()

  const fetcher = useCallback(
    () => listPayoutBatches({ limit: PAGE_SIZE, offset, status: status || undefined }),
    [offset, status]
  )
  const { data, loading, error, reload } = useAsync(fetcher, null)

  function setParam(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    // Any filter change invalidates the current page.
    if (key !== 'offset') next.delete('offset')
    setParams(next, { replace: true })
  }

  const all = useMemo(() => data?.batches ?? [], [data])

  // Did the server honour `status`? If any returned row disagrees, it did not.
  const serverFiltered = !status || all.every((b) => b.status === status)

  const rows = useMemo(() => {
    let list = all
    if (status && !serverFiltered) list = list.filter((b) => b.status === status)
    const q = search.trim().toLowerCase()
    if (q) {
      list = list.filter((b) => {
        const owner = resolveOwner(b.ownerId)
        return (
          (b.batchNumber || '').toLowerCase().includes(q) ||
          (owner.known && owner.name.toLowerCase().includes(q)) ||
          (b.paymentReference || '').toLowerCase().includes(q)
        )
      })
    }
    return list
  }, [all, status, serverFiltered, search, resolveOwner])

  // Counts describe the loaded page only — the list endpoint returns no
  // per-status totals, so the tiles say "on this page" rather than implying
  // they cover the whole system.
  const counts = useMemo(() => {
    const c = {}
    for (const b of all) c[b.status] = (c[b.status] || 0) + 1
    return c
  }, [all])

  const awaitingValue = (counts[STATUS.PENDING_REVIEW] || 0) + (counts[STATUS.DRAFT] || 0)
  const approvedUnpaid = all
    .filter((b) => b.status === STATUS.APPROVED)
    .reduce((sum, b) => sum + (b.netPayout ?? 0), 0)

  const totalPages = data?.totalPages ?? 1
  const page = data?.page ?? 1

  return (
    <div>
      <PageHeader
        title="Payouts"
        subtitle="Prepare, review, approve and record the payments made to yacht owners."
        actions={
          <Button onClick={() => setWizardOpen(true)}>
            <Icon name="plus" size={16} /> New payout
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Payout batches" value={data?.total ?? '—'} icon="wallet" delta="Across the system" />
        <StatCard
          label="Needs attention"
          value={awaitingValue}
          icon="clock"
          delta="Draft or in review, on this page"
        />
        <StatCard
          label="Approved, not yet paid"
          value={formatMoney(approvedUnpaid)}
          icon="check"
          delta="On this page"
        />
        <StatCard label="Paid" value={counts[STATUS.PAID] || 0} icon="wallet" delta="On this page" />
      </div>

      <Card className="mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Dropdown
            label="Status"
            value={status}
            onChange={(v) => setParam('status', v)}
            options={STATUS_OPTIONS}
          />
          <Input
            label="Search this page"
            placeholder="Batch number, owner or reference"
            value={search}
            onChange={(e) => setParam('q', e.target.value)}
          />
          <div className="flex items-end">
            <Button variant="secondary" onClick={reload} disabled={loading}>
              <Icon name="refresh" size={16} className={loading ? 'animate-spin' : ''} /> Refresh
            </Button>
          </div>
        </div>

        {status && !serverFiltered && all.length > 0 && (
          <p className="mt-3 text-xs text-text-muted flex items-start gap-1.5">
            <Icon name="info" size={14} className="shrink-0 mt-0.5" />
            The server returned every status, so this filter was applied to the loaded page only.
            Counts and pagination still describe the unfiltered list.
          </p>
        )}
      </Card>

      {error && (
        <div role="alert" className="mb-4 rounded-xl px-4 py-3 bg-status-offline/10 text-status-offline text-sm">
          {error}
        </div>
      )}

      <Card>
        {loading ? (
          <div className="py-16 text-center text-text-muted text-sm">Loading payouts…</div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon="wallet"
            title={all.length === 0 ? 'No payout batches yet' : 'No batches match this filter'}
            hint={
              all.length === 0
                ? 'A payout batch collects one owner’s bookings over a date range, then carries them through review, approval and payment.'
                : 'Try clearing the status filter or the search box.'
            }
            action={
              all.length === 0 ? (
                <Button onClick={() => setWizardOpen(true)}>
                  <Icon name="plus" size={16} /> New payout
                </Button>
              ) : null
            }
          />
        ) : (
          <Table
            caption="Payout batches"
            onRowClick={(row) => navigate(`/payouts/${row.id}`)}
            columns={[
              {
                key: 'batchNumber',
                header: 'Batch',
                render: (b) => (
                  <div>
                    <div className="font-semibold text-navy tabular-nums">{b.batchNumber || '—'}</div>
                    <div className="text-xs text-text-muted">Created {formatDate(b.createdAt)}</div>
                  </div>
                ),
              },
              {
                key: 'ownerId',
                header: 'Owner',
                render: (b) => {
                  const owner = resolveOwner(b.ownerId)
                  return owner.known ? (
                    <Link
                      to={`/owners/${b.ownerId}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-navy hover:underline"
                    >
                      {owner.name}
                    </Link>
                  ) : (
                    <span className="text-text-muted tabular-nums" title={b.ownerId || ''}>
                      {owner.name}
                    </span>
                  )
                },
              },
              {
                key: 'period',
                header: 'Booking period',
                render: (b) => (
                  <span className="text-sm">
                    {formatDate(b.fromDate)} – {formatDate(b.toDate)}
                  </span>
                ),
              },
              {
                key: 'grossRevenue',
                header: 'Gross',
                render: (b) => <span className="tabular-nums">{formatMoney(b.grossRevenue, { dash: true })}</span>,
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
                render: (b) => (
                  <div className="flex flex-col gap-1 items-start">
                    <PayoutStatusChip status={b.status} />
                    {b.status === STATUS.PAID && b.paidAt && (
                      <span className="text-xs text-text-muted">{formatDateTime(b.paidAt)}</span>
                    )}
                  </div>
                ),
              },
            ]}
            rows={rows}
          />
        )}
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <span className="text-xs text-text-muted">
            Page {page} of {totalPages} · {data?.total ?? 0} batches
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={offset <= 0}
              onClick={() => setParam('offset', String(Math.max(0, offset - PAGE_SIZE)))}
            >
              <Icon name="chevronLeft" size={16} /> Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setParam('offset', String(offset + PAGE_SIZE))}
            >
              Next <Icon name="chevronRight" size={16} />
            </Button>
          </div>
        </div>
      )}

      <PayoutCreateWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onCreated={(batchId) => {
          setWizardOpen(false)
          navigate(`/payouts/${batchId}`)
        }}
      />
    </div>
  )
}
