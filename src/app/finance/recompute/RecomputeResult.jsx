/**
 * The receipt shown after any recompute, for all three scopes.
 *
 * The three endpoints return different shapes (recompute-all has owner counters
 * and no "unchanged"; per-owner has "unchanged"; per-booking returns a payout
 * and no counters at all), so mapRecomputeResult() normalises them and this
 * renders whatever is present.
 *
 * A non-"success" status is a WARNING, not a failure and not a success — the
 * per-booking endpoint answers HTTP 200 with `missing_owner_mapping`.
 */
import { Link } from 'react-router-dom'
import Icon from '../../../components/ui/Icon.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import { formatMoney } from '../../../lib/money.js'

function Counter({ label, value, tone = 'default' }) {
  if (value == null) return null
  const tones = {
    default: 'text-navy',
    good: 'text-status-available',
    bad: 'text-status-offline',
  }
  const isBad = tone === 'bad' && value > 0
  return (
    <div
      className={[
        'rounded-xl px-3 py-2.5 border',
        isBad ? 'bg-status-offline/5 border-status-offline/30' : 'bg-shell/60 border-divider-blue/50',
      ].join(' ')}
    >
      <div className="text-[10px] uppercase tracking-wide text-text-muted flex items-center gap-1">
        {isBad && <Icon name="warning" size={11} className="text-status-offline" />}
        {label}
      </div>
      <div className={`text-lg font-bold tabular-nums ${isBad ? tones.bad : tones[tone]}`}>{value}</div>
    </div>
  )
}

/** Turn `missing_owner_mapping` into "Missing owner mapping". */
function humaniseStatus(status = '') {
  return status.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
}

export default function RecomputeResult({ result }) {
  if (!result) return null

  const { counts, ok, status, scope } = result
  const failed =
    (counts.ownersFailed ?? 0) + (counts.bookingsFailed ?? 0) > 0

  const tone = !ok || failed ? 'warn' : 'success'

  return (
    <div className="space-y-3">
      <div
        className={[
          'flex items-start gap-3 rounded-xl px-3.5 py-3 border',
          tone === 'success'
            ? 'bg-status-available/5 border-status-available/30'
            : 'bg-status-trip/10 border-status-trip/40',
        ].join(' ')}
      >
        <Icon
          name={tone === 'success' ? 'check' : 'warning'}
          size={18}
          className={`shrink-0 mt-0.5 ${
            tone === 'success' ? 'text-status-available' : 'text-status-trip'
          }`}
        />
        <div className="min-w-0">
          <div className="text-sm font-semibold text-navy">
            {tone === 'success' ? 'Recompute finished' : 'Recompute finished with warnings'}
          </div>
          {!ok && (
            <div className="text-sm text-text-slate mt-0.5">
              The server reported <Badge variant="warn">{humaniseStatus(status)}</Badge>
            </div>
          )}
          {ok && failed && (
            <div className="text-sm text-text-slate mt-0.5">
              Some records could not be processed — see the failed counts below.
            </div>
          )}
        </div>
      </div>

      {/* Counters — only those the endpoint actually returned. */}
      {(counts.ownersTotal != null || counts.bookingsProcessed != null) && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <Counter label="Owners total" value={counts.ownersTotal} />
          <Counter label="Owners processed" value={counts.ownersProcessed} />
          <Counter label="Owners failed" value={counts.ownersFailed} tone="bad" />
          <Counter label="Bookings processed" value={counts.bookingsProcessed} />
          <Counter label="Bookings updated" value={counts.bookingsUpdated} tone="good" />
          <Counter label="Bookings unchanged" value={counts.bookingsUnchanged} />
          <Counter label="Bookings failed" value={counts.bookingsFailed} tone="bad" />
        </div>
      )}

      {/* Per-booking scope: payout + the unmapped-owner escape hatch. */}
      {scope === 'booking' && (
        <div className="rounded-xl border border-divider-blue/50 bg-shell/60 px-3.5 py-3 space-y-2">
          {result.totalOwedToOwner != null && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-text-muted">Owed to owner</span>
              <span className="font-bold text-navy tabular-nums">
                {formatMoney(result.totalOwedToOwner)}
              </span>
            </div>
          )}
          {result.updated != null && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-text-muted">Snapshot updated</span>
              <Badge variant={result.updated ? 'success' : 'muted'}>
                {result.updated ? 'Yes' : 'No'}
              </Badge>
            </div>
          )}
          {status === 'missing_owner_mapping' && (
            <div className="pt-2 border-t border-divider-blue/50 text-sm text-text-slate">
              This booking&rsquo;s yacht has no owner mapped for the booking date, so the
              payout could not be attributed.
              {result.yachtId && (
                <>
                  {' '}
                  <Link
                    to={`/yachts/${result.yachtId}`}
                    className="text-link font-medium hover:underline inline-flex items-center gap-1"
                  >
                    Assign an owner to this yacht <Icon name="chevronRight" size={13} />
                  </Link>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
