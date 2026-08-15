/**
 * A ranked bar list — CSS widths, no charting dependency.
 *
 * The app carries four runtime dependencies in total (react, react-dom,
 * react-router, tailwind). Adding a charting library for four small comparison
 * visuals would multiply the bundle for something the design language already
 * expresses in a div. Bars here are the same rounded, tinted vocabulary as the
 * rest of the admin.
 *
 * Accessibility: the bar is decorative (`aria-hidden`) and the real figure is
 * text beside it, so the list reads correctly with no images and in a screen
 * reader. Colour is never the only signal — every row is labelled and valued.
 *
 * Negative values are possible (an owner can end a period net-negative once
 * ledger debits land), so the scale uses the largest ABSOLUTE value and a
 * negative bar is tinted differently and noted in its label.
 */
import { Link } from 'react-router-dom'
import Icon from '../../components/ui/Icon.jsx'

export default function BarList({
  items = [],
  /** (item) => number — what the bar length represents. */
  metric,
  /** (item) => string — the formatted figure shown on the right. */
  format,
  /** (item) => string — optional secondary line under the label. */
  subLabel,
  /** (item) => string — optional route the label links to. */
  linkTo,
  emptyText = 'Nothing to compare yet.',
}) {
  if (items.length === 0) {
    return <p className="text-sm text-text-muted py-6 text-center">{emptyText}</p>
  }

  const values = items.map((i) => metric(i) ?? 0)
  const scale = Math.max(...values.map(Math.abs), 0)
  const total = values.reduce((a, b) => a + b, 0)

  return (
    <ul className="space-y-3">
      {items.map((item, i) => {
        const value = metric(item) ?? 0
        const width = scale > 0 ? Math.max(2, (Math.abs(value) / scale) * 100) : 0
        const share = total > 0 && value > 0 ? (value / total) * 100 : null
        const negative = value < 0
        const to = linkTo?.(item)

        return (
          <li key={item.id ?? i}>
            <div className="flex items-baseline justify-between gap-3 mb-1">
              <div className="min-w-0">
                {to ? (
                  <Link to={to} className="font-medium text-navy hover:underline truncate">
                    {item.label}
                  </Link>
                ) : (
                  <span className="font-medium text-navy truncate">{item.label}</span>
                )}
                {subLabel && (
                  <span className="block text-xs text-text-muted truncate">{subLabel(item)}</span>
                )}
              </div>
              <div className="text-right shrink-0">
                <span className="tabular-nums font-semibold text-navy">{format(item)}</span>
                {share != null && (
                  <span className="block text-[11px] text-text-muted tabular-nums">
                    {share.toFixed(share < 10 ? 1 : 0)}% of total
                  </span>
                )}
                {negative && (
                  <span className="block text-[11px] text-status-offline">
                    <Icon name="warning" size={10} className="inline-block mr-0.5 -mt-0.5" />
                    negative
                  </span>
                )}
              </div>
            </div>
            <div className="h-2 rounded-full bg-chip overflow-hidden" aria-hidden="true">
              <div
                className={`h-full rounded-full ${negative ? 'bg-status-offline/70' : 'bg-navy-btn'}`}
                style={{ width: `${width}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
