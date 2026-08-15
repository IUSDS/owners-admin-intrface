/**
 * The payout money breakdown.
 *
 * Every figure here is the server's. The client never recomputes `net_payout`
 * from its parts — see the house rule in api/payouts.js. What the client DOES
 * do is check the server's own arithmetic and say so when it disagrees, which
 * is a different thing: it surfaces a discrepancy instead of hiding it behind a
 * number the client invented.
 *
 * Line order follows the documented formula (doc §4):
 *   net_payout = gross_revenue − total_expenses + credits − debits
 */
import { formatMoney, formatMoneyDelta } from '../../lib/money.js'
import Icon from '../../components/ui/Icon.jsx'

function Line({ label, value, hint, tone = 'default', strong = false, signed = false }) {
  return (
    <div
      className={[
        'flex items-baseline justify-between gap-4 py-2',
        strong ? 'border-t border-divider-blue pt-3 mt-1' : '',
      ].join(' ')}
    >
      <div className="min-w-0">
        <div className={strong ? 'text-navy font-semibold' : 'text-text-slate text-sm'}>{label}</div>
        {hint && <div className="text-xs text-text-muted mt-0.5">{hint}</div>}
      </div>
      <div
        className={[
          'tabular-nums shrink-0',
          strong ? 'text-xl font-bold text-navy' : 'text-sm',
          tone === 'credit' ? 'text-status-available' : '',
          tone === 'debit' ? 'text-status-offline' : '',
          tone === 'muted' ? 'text-text-muted' : '',
        ].join(' ')}
      >
        {signed ? formatMoneyDelta(value) : formatMoney(value, { dash: true })}
      </div>
    </div>
  )
}

export default function PayoutMoneyLines({ batch }) {
  if (!batch) return null

  const credits = batch.adjustments
    .filter((a) => a.adjustmentType === 'credit')
    .reduce((sum, a) => sum + (a.amount ?? 0), 0)
  const debits = batch.adjustments
    .filter((a) => a.adjustmentType === 'debit')
    .reduce((sum, a) => sum + (a.amount ?? 0), 0)

  // Server figures only — this is a CHECK of the server's arithmetic, never a
  // replacement for it. Only meaningful when the batch actually carried its
  // adjustments array (summary payloads omit it).
  const expected =
    batch.grossRevenue != null && batch.totalExpenses != null && batch.hasAdjustments
      ? batch.grossRevenue - batch.totalExpenses + credits - debits
      : null
  const mismatch =
    expected != null && batch.netPayout != null && Math.abs(expected - batch.netPayout) > 0.005

  return (
    <div>
      <Line
        label="Gross revenue"
        value={batch.grossRevenue}
        hint={
          batch.hasItems
            ? `Sum of ${batch.items.length} booking${batch.items.length === 1 ? '' : 's'}, each at its own owner-owed amount`
            : 'Sum of the included bookings'
        }
      />
      <Line
        label="Total expenses"
        value={batch.totalExpenses == null ? null : -batch.totalExpenses}
        tone={batch.totalExpenses ? 'debit' : 'muted'}
        hint="Recorded by the finance engine, not entered here"
      />
      {batch.hasAdjustments && (
        <>
          <Line
            label="Credit adjustments"
            value={credits}
            tone={credits ? 'credit' : 'muted'}
            signed={credits > 0}
          />
          <Line
            label="Debit adjustments"
            value={debits ? -debits : 0}
            tone={debits ? 'debit' : 'muted'}
            signed={debits > 0}
          />
        </>
      )}
      {!batch.hasAdjustments && batch.totalAdjustments != null && (
        <Line
          label="Total adjustments"
          value={batch.totalAdjustments}
          tone={batch.totalAdjustments < 0 ? 'debit' : batch.totalAdjustments > 0 ? 'credit' : 'muted'}
        />
      )}

      <Line label="Net payout" value={batch.netPayout} strong />

      {mismatch && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl px-3 py-2 bg-status-trip/10 text-sm text-text-slate"
        >
          <Icon name="warning" size={16} className="shrink-0 mt-0.5 text-status-trip" />
          <span>
            The server&rsquo;s net payout ({formatMoney(batch.netPayout)}) does not match its own
            components ({formatMoney(expected)}). The server figure is shown above and is what will
            be paid — raise this with the backend team before approving.
          </span>
        </div>
      )}
    </div>
  )
}
