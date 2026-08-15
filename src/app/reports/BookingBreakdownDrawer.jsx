/**
 * "Review the financial breakdown of an individual booking" — without leaving
 * the report.
 *
 * Two halves:
 *
 * 1. **The waterfall** (see breakdown.js) — every line item the row carries,
 *    anchored at the server's own `net_revenue`, `owner_gross` and `owner_net`.
 *    When the confirmed identity disagrees with the server, the gap is shown,
 *    not hidden: that is a stale snapshot or corrupt input, and it is exactly
 *    what an admin reviewing a payout needs to catch.
 *
 * 2. **This booking's ledger** — fetched from `/admin/expense-ledger/entries`
 *    with `booking_id`, which the backend confirmed is a real server-side filter
 *    (Q22). The *reports* ledger endpoint has no `booking_id` filter at all, so
 *    this is the only way to answer the question exactly rather than by
 *    narrowing whatever happened to be on the loaded page.
 *
 *    Rows are split admin / system for the same reason the ledger tab splits its
 *    totals: 6 of the 7 rows in the API doc's sample are recompute audit deltas,
 *    and summing those as money produces a number that means nothing.
 *
 * The rows are rendered as a compact list rather than through `LedgerEntryTable`
 * — that table is ten columns wide and read-only here, so its edit/void controls
 * and horizontal scroll would both be wrong inside a drawer.
 */
import { useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import Drawer from '../../components/ui/Drawer.jsx'
import Icon from '../../components/ui/Icon.jsx'
import Badge, { STATUS_VARIANT } from '../../components/ui/Badge.jsx'
import CopyButton from '../../components/ui/CopyButton.jsx'
import Disclosure from '../../components/ui/Disclosure.jsx'
import useAsync from '../../hooks/useAsync.js'
import { listLedgerEntries } from '../../api/ledger.js'
import { formatDateSafe, formatDateTime } from '../../lib/format.js'
import { formatMoney, formatMoneyDelta } from '../../lib/money.js'
import { CategoryChip, EntryAmount, SourceChip, StatusChip } from '../ledger/entries/LedgerChips.jsx'
import { isSystemEntry, isVoided, signedAmount } from '../ledger/entries/categories.js'
import { buildBreakdown } from './breakdown.js'
import DataQualityChip from './DataQualityChip.jsx'

function WaterfallLine({ line }) {
  const { label, value, sign, subtotal, total, note, opening, reimbursement } = line

  if (subtotal) {
    return (
      <div
        className={[
          'flex items-baseline justify-between gap-3 py-2.5 border-t',
          total ? 'border-navy/30 mt-1' : 'border-divider-blue',
        ].join(' ')}
      >
        <div className="min-w-0">
          <div className={total ? 'font-bold text-navy' : 'font-semibold text-navy'}>{label}</div>
          {note && <div className="text-[11px] text-text-muted">{note}</div>}
        </div>
        <div
          className={[
            'tabular-nums shrink-0',
            total ? 'text-xl font-bold text-navy' : 'font-semibold text-navy',
          ].join(' ')}
        >
          {formatMoney(value, { dash: true })}
        </div>
      </div>
    )
  }

  const empty = value == null || value === 0
  // Sign 0 = direction unconfirmed by the backend (ledger total, plan Q62).
  // The opening line gets no marker — it is the starting figure, not a movement.
  const prefix = opening ? '' : sign === 0 ? '±' : sign > 0 ? '+' : '−'

  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <div className="min-w-0">
        <span className={empty ? 'text-text-placeholder' : 'text-text-slate'}>
          <span className="inline-block w-4 text-text-muted font-mono">{prefix}</span>
          {label}
        </span>
        {note && <div className="text-[11px] text-text-muted pl-4">{note}</div>}
      </div>
      <span
        className={[
          'tabular-nums shrink-0',
          // Green means REIMBURSEMENT, not "positive number" — otherwise the base
          // rate reads as money flowing back to the owner and the one distinction
          // this breakdown exists to make is lost.
          empty ? 'text-text-placeholder' : reimbursement ? 'text-status-available' : 'text-text-slate',
        ].join(' ')}
      >
        {formatMoney(value, { dash: true })}
      </span>
    </div>
  )
}

function LedgerRow({ entry }) {
  return (
    <li className="py-2.5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div
          className={[
            'text-sm font-medium truncate',
            isVoided(entry) ? 'text-text-placeholder line-through' : 'text-navy',
          ].join(' ')}
        >
          {entry.expenseItem}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 mt-1">
          <CategoryChip category={entry.category} />
          <SourceChip source={entry.source} />
          {isVoided(entry) && <StatusChip status={entry.status} />}
        </div>
        <div className="text-[11px] text-text-muted mt-1">
          {formatDateSafe(entry.expenseDate)}
          {entry.oldValue != null && entry.newValue != null && (
            <> · was {formatMoney(entry.oldValue)} → {formatMoney(entry.newValue)}</>
          )}
        </div>
      </div>
      <EntryAmount entry={entry} className="shrink-0" />
    </li>
  )
}

export default function BookingBreakdownDrawer({ row, onClose }) {
  const open = Boolean(row)
  const bookingId = row?.bookingId

  const fetcher = useCallback(
    () => (bookingId ? listLedgerEntries({ bookingId, limit: 100 }) : Promise.resolve(null)),
    [bookingId]
  )
  const { data: ledger, loading: ledgerLoading, error: ledgerError } = useAsync(fetcher, null, {
    enabled: open && Boolean(bookingId),
  })

  const { lines, mismatch } = useMemo(() => buildBreakdown(row), [row])

  const entries = ledger?.entries ?? []
  const adminEntries = entries.filter((e) => !isSystemEntry(e) && !isVoided(e))
  const systemEntries = entries.filter((e) => isSystemEntry(e))
  const voidedEntries = entries.filter((e) => isVoided(e) && !isSystemEntry(e))
  const adminNet = adminEntries.reduce((sum, e) => sum + signedAmount(e), 0)

  if (!row) return null

  return (
    <Drawer open={open} onClose={onClose} size="lg" title={`Booking ${row.bookingId ?? ''}`}>
      {/* Identity */}
      <div className="flex flex-wrap items-center gap-2 mb-1">
        <Badge variant={STATUS_VARIANT[row.bookingSource] || 'default'}>{row.bookingSource || '—'}</Badge>
        <Badge variant={STATUS_VARIANT[(row.bookingStatus || '').toUpperCase()] || 'default'}>
          {row.bookingStatus || '—'}
        </Badge>
        <DataQualityChip row={row} />
        <CopyButton value={String(row.bookingId ?? '')} what="Booking ID" />
      </div>

      <div className="text-sm text-text-slate">
        {row.yachtId ? (
          <Link to={`/yachts/${row.yachtId}`} className="font-semibold text-navy hover:underline">
            {row.yachtName}
          </Link>
        ) : (
          <span className="font-semibold text-navy">{row.yachtName}</span>
        )}
        {row.contact && <span className="text-text-muted"> · {row.contact}</span>}
      </div>
      <div className="text-xs text-text-muted mt-0.5">
        {formatDateTime(row.startAt)} → {formatDateTime(row.endAt)}
        {row.hours != null && (
          <span className={row.hours < 0 ? 'text-status-offline font-medium' : ''}>
            {' '}· {row.hours} hrs
          </span>
        )}
      </div>

      {row.requiresAdminFlag && row.adminMessage && (
        <div className="mt-3 rounded-xl px-3 py-2 bg-status-trip/10 text-xs text-text-slate flex items-start gap-2">
          <Icon name="flag" size={14} className="shrink-0 mt-0.5 text-status-trip" />
          <span>{row.adminMessage}</span>
        </div>
      )}

      {/* Waterfall */}
      <h3 className="text-navy font-semibold mt-5 mb-1">Financial breakdown</h3>
      <div className="text-[11px] text-text-muted mb-2">
        Marina commons and fuel are reimbursed <span className="font-medium">to</span> the owner, so
        they add to the payout rather than reducing it.
      </div>

      <div className="rounded-2xl border border-divider-blue/60 px-4 py-2">
        {lines.map((line) => (
          <WaterfallLine key={line.key} line={line} />
        ))}
      </div>

      {mismatch && (
        <div
          role="alert"
          className="mt-3 rounded-xl px-3 py-2.5 bg-status-offline/10 text-xs text-text-slate flex items-start gap-2"
        >
          <Icon name="warning" size={14} className="shrink-0 mt-0.5 text-status-offline" />
          <span>
            <span className="font-semibold text-status-offline">
              {mismatch.at} doesn’t match its own line items.
            </span>{' '}
            The lines above add to {formatMoney(mismatch.expected)} but the server reports{' '}
            {formatMoney(mismatch.actual)} — a gap of {formatMoneyDelta(mismatch.delta)}. The
            server’s figure is what will be paid. This usually means the snapshot is stale; try
            recomputing the booking.
          </span>
        </div>
      )}

      {/* This booking's ledger */}
      <h3 className="text-navy font-semibold mt-6 mb-1">Ledger for this booking</h3>

      {ledgerError ? (
        <p className="text-xs text-status-offline">{ledgerError}</p>
      ) : ledgerLoading ? (
        <p className="text-xs text-text-muted flex items-center gap-1.5">
          <Icon name="refresh" size={12} className="animate-spin" /> Loading ledger…
        </p>
      ) : entries.length === 0 ? (
        <p className="text-xs text-text-muted">No ledger entries recorded against this booking.</p>
      ) : (
        <>
          <div className="flex items-baseline justify-between gap-3 rounded-xl bg-chip px-3 py-2 mb-1">
            <span className="text-xs text-text-slate">
              {adminEntries.length} admin {adminEntries.length === 1 ? 'entry' : 'entries'} — real
              money
            </span>
            <span className="tabular-nums font-semibold text-navy">{formatMoneyDelta(adminNet)}</span>
          </div>

          {adminEntries.length > 0 ? (
            <ul className="divide-y divide-divider-blue/40">
              {adminEntries.map((e) => (
                <LedgerRow key={e.id} entry={e} />
              ))}
            </ul>
          ) : (
            <p className="text-xs text-text-muted py-2">
              No admin entries — everything below was written by the recompute engine.
            </p>
          )}

          {voidedEntries.length > 0 && (
            <Disclosure
              className="mt-3"
              title="Voided admin entries"
              subtitle="Kept for history; they do not affect the payout."
              meta={<span className="text-xs text-text-muted tabular-nums">{voidedEntries.length}</span>}
            >
              <ul className="divide-y divide-divider-blue/40">
                {voidedEntries.map((e) => (
                  <LedgerRow key={e.id} entry={e} />
                ))}
              </ul>
            </Disclosure>
          )}

          {systemEntries.length > 0 && (
            <Disclosure
              className="mt-3"
              title="System audit trail"
              subtitle="Written by the recompute engine to record what moved. Not additional money — do not sum these."
              icon="settings"
              meta={<span className="text-xs text-text-muted tabular-nums">{systemEntries.length}</span>}
            >
              <ul className="divide-y divide-divider-blue/40">
                {systemEntries.map((e) => (
                  <LedgerRow key={e.id} entry={e} />
                ))}
              </ul>
            </Disclosure>
          )}
        </>
      )}

      {/* Branch out */}
      <h3 className="text-navy font-semibold mt-6 mb-2">Open elsewhere</h3>
      <div className="flex flex-wrap gap-2">
        <Link
          to={`/bookings/${row.bookingSource || 'KYC'}/${row.bookingId}`}
          className="inline-flex items-center gap-2 h-8 px-3 rounded-xl bg-white text-navy border border-navy/30 hover:border-navy hover:bg-chip text-xs font-medium transition-colors"
        >
          <Icon name="book" size={14} /> Booking detail
        </Link>
        <Link
          to={`/ledger/snapshots/${row.bookingId}`}
          className="inline-flex items-center gap-2 h-8 px-3 rounded-xl bg-white text-navy border border-navy/30 hover:border-navy hover:bg-chip text-xs font-medium transition-colors"
        >
          <Icon name="chart" size={14} /> Finance snapshot
        </Link>
        <Link
          to={`/ledger/entries?booking_id=${encodeURIComponent(row.bookingId ?? '')}`}
          className="inline-flex items-center gap-2 h-8 px-3 rounded-xl bg-white text-navy border border-navy/30 hover:border-navy hover:bg-chip text-xs font-medium transition-colors"
        >
          <Icon name="book" size={14} /> Full ledger
        </Link>
        {row.requiresAdminFlag && (
          <Link
            to="/flags"
            className="inline-flex items-center gap-2 h-8 px-3 rounded-xl bg-white text-navy border border-navy/30 hover:border-navy hover:bg-chip text-xs font-medium transition-colors"
          >
            <Icon name="flag" size={14} /> Flags
          </Link>
        )}
      </div>
    </Drawer>
  )
}
