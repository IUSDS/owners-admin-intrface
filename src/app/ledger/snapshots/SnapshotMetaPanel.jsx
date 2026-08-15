/**
 * Layer 3 — provenance. Everything here is collapsed by default.
 *
 * Integrity hashes, timing, the engine's ledger writeback, and the raw booking
 * row. This is the material you need when reconciling a disputed payout and
 * noise the other 95% of the time, which is exactly what a disclosure is for.
 */
import { Link } from 'react-router-dom'
import Disclosure from '../../../components/ui/Disclosure.jsx'
import CopyButton from '../../../components/ui/CopyButton.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import { formatDateTime } from '../../../lib/format.js'

function HashRow({ label, value }) {
  return (
    <div className="py-2.5 border-b border-divider-blue/40 last:border-b-0">
      <dt className="text-[11px] uppercase tracking-wide text-text-muted mb-1">{label}</dt>
      <dd className="flex items-center gap-2 min-w-0">
        {value ? (
          <>
            <code className="font-mono text-xs text-text-slate truncate" title={value}>
              {value.slice(0, 16)}…{value.slice(-8)}
            </code>
            <CopyButton value={value} label="" what={label} />
          </>
        ) : (
          <span className="text-sm text-text-placeholder">—</span>
        )}
      </dd>
    </div>
  )
}

/** The ~40-field booking row, rendered once — `raw` is the same data again. */
function BookingRowGrid({ row }) {
  const entries = Object.entries(row).filter(([k]) => k !== 'raw')
  if (entries.length === 0) return <p className="text-sm text-text-muted">No booking row recorded.</p>

  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6">
      {entries.map(([key, value]) => (
        <div key={key} className="py-2 border-b border-divider-blue/40">
          <dt className="text-[11px] uppercase tracking-wide text-text-muted">
            {key.replace(/_/g, ' ')}
          </dt>
          <dd className="mt-0.5 text-sm text-text-slate break-words">
            {value == null || value === '' ? (
              <span className="text-text-placeholder">—</span>
            ) : typeof value === 'object' ? (
              <span className="text-text-placeholder italic">nested object</span>
            ) : (
              String(value)
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export default function SnapshotMetaPanel({ snapshot }) {
  const impact = snapshot.ledgerImpact ?? []
  const bookingRow = snapshot.current?.bookingRow

  return (
    <div className="space-y-3">
      <Disclosure
        title="Integrity & timing"
        subtitle="Snapshot hashes and when the engine last touched this booking."
        icon="shield"
      >
        <dl>
          <HashRow label="Current snapshot hash" value={snapshot.currentHash} />
          <HashRow label="Previous snapshot hash" value={snapshot.previousHash} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
            <div className="py-2.5">
              <dt className="text-[11px] uppercase tracking-wide text-text-muted">Last recomputed</dt>
              <dd className="mt-0.5 text-sm text-text-slate font-medium">
                {formatDateTime(snapshot.lastRecomputedAt)}
              </dd>
            </div>
            <div className="py-2.5">
              <dt className="text-[11px] uppercase tracking-wide text-text-muted">Last seen</dt>
              <dd className="mt-0.5 text-sm text-text-slate font-medium">
                {formatDateTime(snapshot.lastSeenAt)}
              </dd>
            </div>
          </div>
        </dl>
        <p className="mt-2 text-[11px] text-text-muted">
          Timestamps carry no timezone and are shown in your browser's local time.
        </p>
      </Disclosure>

      <Disclosure
        title="Ledger impact"
        subtitle="Entries the engine wrote when it last recomputed this booking."
        icon="book"
        meta={
          impact.length > 0 ? (
            <Badge variant="warn">{impact.length}</Badge>
          ) : (
            <Badge variant="muted">none</Badge>
          )
        }
      >
        {impact.length === 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-text-muted">
              The last recompute recorded no ledger writeback for this booking.
            </p>
            <p className="text-xs text-text-muted">
              This field is populated by the engine at recompute time and does not necessarily
              correspond to the changes listed above — a booking can have ledger entries from
              earlier recomputes that do not appear here.
            </p>
            {snapshot.bookingId && (
              <Link
                to={`/ledger/entries?booking_id=${snapshot.bookingId}`}
                className="inline-flex items-center gap-1.5 text-sm text-link font-medium hover:underline"
              >
                <Icon name="book" size={14} /> View this booking's ledger entries
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <ul className="space-y-2">
              {impact.map((item, i) => (
                <li
                  key={item?.id ?? i}
                  className="rounded-xl border border-divider-blue/60 bg-shell/60 px-3.5 py-2.5"
                >
                  {typeof item === 'object' && item !== null ? (
                    <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 text-sm">
                      {Object.entries(item).map(([k, v]) => (
                        <div key={k}>
                          <dt className="text-[11px] uppercase tracking-wide text-text-muted">
                            {k.replace(/_/g, ' ')}
                          </dt>
                          <dd className="text-text-slate break-words">{String(v ?? '—')}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <span className="text-sm text-text-slate">{String(item)}</span>
                  )}
                </li>
              ))}
            </ul>
            {snapshot.bookingId && (
              <Link
                to={`/ledger/entries?booking_id=${snapshot.bookingId}`}
                className="inline-flex items-center gap-1.5 text-sm text-link font-medium hover:underline"
              >
                <Icon name="book" size={14} /> View this booking's ledger entries
              </Link>
            )}
          </div>
        )}
      </Disclosure>

      {bookingRow && (
        <Disclosure
          title="Source booking row"
          subtitle="The booking record the calculation was run against."
          icon="calendar"
        >
          <BookingRowGrid row={bookingRow} />
        </Disclosure>
      )}
    </div>
  )
}
