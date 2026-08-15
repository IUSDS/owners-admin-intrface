/**
 * The booking picker for a payout batch.
 *
 * Blocked bookings are shown, not filtered out. A booking that silently fails to
 * appear looks like a wrong date range; a booking shown greyed out with
 * "Already included in payout batch PB-XXXX" is a complete answer. They sit in
 * their own section below the selectable rows so they cannot be mistaken for
 * choices.
 *
 * Selection is a controlled `Set` owned by the wizard, so the running total and
 * the commit step read exactly what the checkboxes show.
 */
import { useId, useMemo } from 'react'
import Icon from '../../components/ui/Icon.jsx'
import Disclosure from '../../components/ui/Disclosure.jsx'
import { formatMoney } from '../../lib/money.js'
import { formatDateTime } from '../../lib/format.js'

function BookingRow({ booking, checked, onToggle, disabled }) {
  const id = useId()
  return (
    <label
      htmlFor={id}
      className={[
        'flex items-start gap-3 px-3 py-3 rounded-xl border transition-colors cursor-pointer',
        checked ? 'border-border-blue bg-card-tint' : 'border-divider-blue/60 hover:bg-chip/60',
      ].join(' ')}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={() => onToggle(booking.bookingId)}
        className="mt-1 h-4 w-4 shrink-0 accent-navy-btn"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-medium text-navy truncate">{booking.yachtName}</span>
          <span className="tabular-nums font-semibold text-navy shrink-0">
            {formatMoney(booking.ownerOwedAmount, { dash: true })}
          </span>
        </div>
        <div className="text-xs text-text-muted mt-0.5 truncate" title={booking.bookingId || ''}>
          {booking.bookingId}
        </div>
        <div className="text-xs text-text-muted mt-0.5">
          {formatDateTime(booking.startAt)} → {formatDateTime(booking.endAt)}
        </div>
      </div>
    </label>
  )
}

export default function EligibleBookingsTable({ bookings, selected, onToggle, onSelectAll, onClearAll, busy }) {
  const eligible = useMemo(() => bookings.filter((b) => b.eligible), [bookings])
  const blocked = useMemo(() => bookings.filter((b) => !b.eligible), [bookings])

  const allSelected = eligible.length > 0 && eligible.every((b) => selected.has(b.bookingId))

  return (
    <div className="space-y-3">
      {eligible.length > 0 && (
        <div className="flex items-center justify-between">
          <span className="text-xs text-text-muted">
            {selected.size} of {eligible.length} selected
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={allSelected ? onClearAll : onSelectAll}
            className="text-xs font-medium text-navy hover:underline disabled:opacity-50"
          >
            {allSelected ? 'Clear all' : 'Select all'}
          </button>
        </div>
      )}

      <div className="space-y-2" role="group" aria-label="Eligible bookings">
        {eligible.map((b) => (
          <BookingRow
            key={b.bookingId}
            booking={b}
            checked={selected.has(b.bookingId)}
            onToggle={onToggle}
            disabled={busy}
          />
        ))}
      </div>

      {blocked.length > 0 && (
        <Disclosure
          title={`${blocked.length} booking${blocked.length === 1 ? '' : 's'} cannot be added`}
          defaultOpen={eligible.length === 0}
        >
          <div className="space-y-2">
            {blocked.map((b) => (
              <div
                key={b.bookingId}
                className="flex items-start gap-3 px-3 py-3 rounded-xl bg-shell/60 border border-divider-blue/40"
              >
                <Icon name="ban" size={16} className="mt-0.5 shrink-0 text-text-muted" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-medium text-text-slate truncate">{b.yachtName}</span>
                    <span className="tabular-nums text-text-muted shrink-0">
                      {formatMoney(b.ownerOwedAmount, { dash: true })}
                    </span>
                  </div>
                  <div className="text-xs text-text-muted mt-0.5 truncate">{b.bookingId}</div>
                  <div className="text-xs text-status-trip mt-1">
                    {b.blockedReason || 'No reason given by the server.'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Disclosure>
      )}
    </div>
  )
}
