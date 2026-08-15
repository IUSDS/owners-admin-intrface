/**
 * One booking's finance snapshot — three layers, tightening as you go down.
 *
 *   1. The verdict   — identity, blockers, the three payout figures, what changed
 *   2. The breakdown — the full waterfall, with Current / Previous / Diff
 *   3. Provenance    — hashes, ledger impact, source row, raw payload (collapsed)
 *
 * The payload carries roughly 160 fields, of which about 18 matter. Everything
 * past layer 1 is one keystroke away rather than on screen by default.
 */
import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageHeader from '../../../components/ui/PageHeader.jsx'
import { Card } from '../../../components/ui/Card.jsx'
import Badge, { STATUS_VARIANT } from '../../../components/ui/Badge.jsx'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import EmptyState from '../../../components/ui/EmptyState.jsx'
import CopyButton from '../../../components/ui/CopyButton.jsx'
import useAsync from '../../../hooks/useAsync.js'
import { getBookingSnapshot } from '../../../api/ledger.js'
import { formatMoney, formatMoneyDelta } from '../../../lib/money.js'
import SnapshotBanners from './SnapshotBanners.jsx'
import SnapshotChangeList from './SnapshotChangeList.jsx'
import SnapshotBreakdown from './SnapshotBreakdown.jsx'
import SnapshotMetaPanel from './SnapshotMetaPanel.jsx'
import RawSnapshotViewer from './RawSnapshotViewer.jsx'
import { deltaTone } from './snapshotFields.js'

/** A headline payout figure, with its movement since the previous snapshot. */
function PayoutTile({ label, value, previous, field, primary = false }) {
  const delta = value != null && previous != null ? value - previous : null
  const changed = delta != null && Math.abs(delta) > 0.005
  const tone = deltaTone(field, delta)

  return (
    <Card className={primary ? '!p-4 border-lift' : '!p-4'}>
      <div className="text-[11px] uppercase tracking-wide text-text-muted mb-1.5">{label}</div>
      <div
        className={[
          'font-bold text-navy tabular-nums',
          primary ? 'text-2xl' : 'text-xl',
        ].join(' ')}
      >
        {formatMoney(value, { dash: true })}
      </div>
      {changed && (
        <div
          className={[
            'mt-1 inline-flex items-center gap-1 text-xs font-semibold tabular-nums',
            tone === 'up' ? 'text-status-available' : 'text-status-offline',
          ].join(' ')}
        >
          <span aria-hidden="true">{delta > 0 ? '▲' : '▼'}</span>
          {formatMoneyDelta(delta)}
          <span className="font-normal text-text-muted">since last recompute</span>
        </div>
      )}
    </Card>
  )
}

export default function SnapshotPage() {
  const { bookingId } = useParams()
  const navigate = useNavigate()
  const [mode, setMode] = useState('diff')

  const fetcher = useCallback(() => getBookingSnapshot(bookingId), [bookingId])
  const { data: snapshot, loading, error, reload } = useAsync(fetcher, null)

  if (loading) {
    return (
      <div className="py-24 flex items-center justify-center gap-2 text-text-muted">
        <Icon name="refresh" size={18} className="animate-spin" />
        <span>Loading snapshot…</span>
      </div>
    )
  }

  if (error) {
    return (
      <EmptyState
        icon="warning"
        title="Couldn’t load the snapshot"
        hint={error}
        action={
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => navigate('/ledger/snapshots')}>
              <Icon name="chevronLeft" size={16} /> Back to search
            </Button>
            <Button variant="primary" onClick={reload}>
              <Icon name="refresh" size={16} /> Try again
            </Button>
          </div>
        }
      />
    )
  }

  if (!snapshot || !snapshot.current) {
    return (
      <EmptyState
        icon="chart"
        title="No snapshot for this booking"
        hint={`Booking ${bookingId} has no saved finance calculation yet. Recompute it from the booking page to create one.`}
        action={
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => navigate('/ledger/snapshots')}>
              <Icon name="chevronLeft" size={16} /> Back to search
            </Button>
            <Link to={`/bookings/KYC/${bookingId}`}>
              <Button variant="primary">
                <Icon name="external" size={16} /> Open booking
              </Button>
            </Link>
          </div>
        }
      />
    )
  }

  const { current, previous } = snapshot

  return (
    <div>
      <PageHeader
        breadcrumbs={[
          { label: 'Ledger', to: '/ledger/entries' },
          { label: 'Snapshots', to: '/ledger/snapshots' },
          { label: `#${snapshot.bookingId}` },
        ]}
        title={snapshot.yachtName}
        subtitle="Saved finance calculation for this booking."
        actions={
          <>
            <Button variant="secondary" onClick={reload}>
              <Icon name="refresh" size={16} /> Refresh
            </Button>
            <Link to={`/bookings/${snapshot.bookingSource || 'KYC'}/${snapshot.bookingId}`}>
              <Button variant="primary">
                <Icon name="external" size={16} /> Open booking
              </Button>
            </Link>
          </>
        }
      />

      {/* Identity */}
      <Card className="!p-4 mb-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wide text-text-muted">Booking</span>
            <code className="font-mono text-sm font-medium text-navy">{snapshot.bookingId}</code>
            <CopyButton value={snapshot.bookingId} label="" what="Booking ID" />
          </div>

          {snapshot.bookingKey && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-wide text-text-muted">Key</span>
              <span className="text-sm font-medium text-text-slate">{snapshot.bookingKey}</span>
            </div>
          )}

          <Badge variant={STATUS_VARIANT[snapshot.bookingSource] || 'default'}>
            {snapshot.bookingSource || '—'}
          </Badge>

          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wide text-text-muted">Yacht</span>
            {snapshot.yachtId ? (
              <Link to={`/yachts/${snapshot.yachtId}`} className="text-sm font-medium text-link hover:underline">
                {snapshot.yachtName}
              </Link>
            ) : (
              <span className="text-sm font-medium text-text-slate">{snapshot.yachtName}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-wide text-text-muted">Owner</span>
            {snapshot.ownerId ? (
              <Link to={`/owners/${snapshot.ownerId}`} className="text-sm font-medium text-link hover:underline">
                {snapshot.ownerName || 'View owner'}
              </Link>
            ) : (
              <Badge variant="danger">Unresolved</Badge>
            )}
          </div>

          <Link
            to={`/ledger/entries?booking_id=${snapshot.bookingId}`}
            className="inline-flex items-center gap-1.5 text-sm text-link font-medium hover:underline ml-auto"
          >
            <Icon name="book" size={14} /> Ledger entries
          </Link>
        </div>
      </Card>

      <SnapshotBanners snapshot={snapshot} />

      {/* Layer 1 — the verdict */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <PayoutTile
          label="Owner gross"
          field="ownerGross"
          value={current.ownerGross}
          previous={previous?.ownerGross}
        />
        <PayoutTile
          label="Kokomo share"
          field="kokomoShare"
          value={current.kokomoShare}
          previous={previous?.kokomoShare}
        />
        <PayoutTile
          label="Total owed to owner"
          field="totalOwedToOwner"
          value={current.totalOwedToOwner}
          previous={previous?.totalOwedToOwner}
          primary
        />
      </div>

      <div className="mb-4">
        <SnapshotChangeList snapshot={snapshot} />
      </div>

      {/* Layer 2 — the breakdown */}
      <div className="mb-4">
        <SnapshotBreakdown snapshot={snapshot} mode={mode} onModeChange={setMode} />
      </div>

      {/* Layer 3 — provenance */}
      <div className="space-y-3">
        <SnapshotMetaPanel snapshot={snapshot} />
        <RawSnapshotViewer snapshot={snapshot} />
      </div>
    </div>
  )
}
