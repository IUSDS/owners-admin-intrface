/**
 * The monthly trend — CSS columns, no charting dependency.
 *
 * Built from divs rather than SVG because the chart has to be fluid inside a
 * card that changes width at three breakpoints: a fixed `viewBox` either
 * distorts the labels under `preserveAspectRatio="none"` or needs a resize
 * observer to avoid it. Percentage-height columns in a flex row are responsive
 * for free and keep the app's existing rounded, tinted vocabulary.
 *
 * Suspect months (see months.js) still count toward the scale — dropping them
 * would misstate the totals — but they are drawn muted and called out beneath.
 *
 * Accessibility: the bars are `aria-hidden` and a visually-hidden table carries
 * the same numbers, so the trend is readable without seeing it. Every column is
 * a real button, so the drill-down is keyboard-reachable.
 */
import { useId } from 'react'
import Icon from '../../components/ui/Icon.jsx'
import { parseMonth, suspectReason } from './months.js'

export default function MonthlyTrend({
  months = [],
  metricKey,
  metricLabel,
  format,
  range,
  onSelect,
}) {
  const captionId = useId()
  if (months.length === 0) return null

  const values = months.map((m) => m[metricKey] ?? 0)
  const scale = Math.max(...values.map(Math.abs), 0)
  // Every label fits up to ~14 columns; past that, thin them out.
  const labelEvery = months.length > 14 ? Math.ceil(months.length / 12) : 1
  const suspects = months
    .map((m) => ({ month: m.month, reason: suspectReason(m.month, range) }))
    .filter((s) => s.reason)

  return (
    <div>
      <div className="flex items-end gap-1.5 h-44" role="img" aria-labelledby={captionId}>
        {months.map((m, i) => {
          const value = m[metricKey] ?? 0
          const height = scale > 0 ? Math.max(value === 0 ? 0 : 2, (Math.abs(value) / scale) * 100) : 0
          const suspect = Boolean(suspectReason(m.month, range))
          const { short } = parseMonth(m.month)

          return (
            <div
              key={m.month || i}
              className="flex-1 min-w-0 flex flex-col items-center justify-end h-full"
            >
              <button
                type="button"
                onClick={() => onSelect?.(m)}
                title={`${short} · ${metricLabel} ${format(value)} · ${m.totalBookings} booking${
                  m.totalBookings === 1 ? '' : 's'
                }${suspect ? ' · flagged below' : ''}`}
                className="w-full h-full flex flex-col justify-end group rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-border-blue/50"
              >
                <span className="block text-[10px] text-text-muted tabular-nums truncate opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  {format(value)}
                </span>
                <span
                  aria-hidden="true"
                  className={[
                    'block w-full rounded-t-lg transition-colors',
                    value === 0
                      ? 'bg-chip'
                      : suspect
                        ? 'bg-status-trip/40 group-hover:bg-status-trip/60'
                        : 'bg-navy-btn group-hover:opacity-80',
                  ].join(' ')}
                  style={{ height: `${height}%`, minHeight: value === 0 ? '3px' : undefined }}
                />
              </button>
              <span
                className={[
                  'mt-1.5 w-full truncate text-center text-[10px] tabular-nums',
                  suspect ? 'text-status-trip font-medium' : 'text-text-muted',
                ].join(' ')}
              >
                {i % labelEvery === 0 ? short : ''}
              </span>
            </div>
          )
        })}
      </div>

      {/* The same numbers, for screen readers and anyone who can't see colour. */}
      <table className="sr-only" id={captionId}>
        <caption>{metricLabel} by month</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">{metricLabel}</th>
            <th scope="col">Bookings</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.month}>
              <th scope="row">{m.month}</th>
              <td>{format(m[metricKey] ?? 0)}</td>
              <td>{m.totalBookings}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {suspects.length > 0 && (
        <ul className="mt-3 space-y-1">
          {suspects.map((s) => (
            <li key={s.month} className="text-xs text-status-trip flex items-start gap-1.5">
              <Icon name="warning" size={13} className="shrink-0 mt-0.5" />
              <span>
                <span className="font-semibold">{s.month}</span> — {s.reason}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
