/**
 * Fuel price history as a timeline with deltas.
 *
 * A plain table of prices makes you do the arithmetic yourself. The point of
 * price history is the *movement*, so each entry carries its change from the
 * one before it, and unit changes are called out explicitly — a gallon→litre
 * switch rescales every fuel calculation and must never read as a price drop.
 */
import Icon from '../../../components/ui/Icon.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import EmptyState from '../../../components/ui/EmptyState.jsx'
import { formatMoney, formatMoneyDelta, formatPercentChange } from '../../../lib/money.js'
import { formatDateTime } from '../../../lib/format.js'

export default function FuelHistoryTimeline({ history }) {
  if (!history || history.length === 0) {
    return (
      <EmptyState
        icon="info"
        title="No price history yet"
        hint="Each fuel price update is recorded here with who changed it and when."
      />
    )
  }

  return (
    <ol className="relative">
      {history.map((h, i) => {
        const prev = history[i + 1] // history is newest-first
        const delta = prev ? h.pricePerGallon - prev.pricePerGallon : null
        const pct = prev ? formatPercentChange(prev.pricePerGallon, h.pricePerGallon) : null
        const unitChanged = prev && prev.unit !== h.unit
        const up = delta != null && delta > 0

        return (
          <li key={h.id} className="relative flex gap-3 pb-5 last:pb-0">
            {/* Rail */}
            <div className="flex flex-col items-center shrink-0">
              <span
                className={[
                  'h-3 w-3 rounded-full ring-4 ring-white',
                  i === 0 ? 'bg-navy' : 'bg-divider-blue',
                ].join(' ')}
              />
              {i < history.length - 1 && <span className="w-px flex-1 bg-divider-blue mt-1" />}
            </div>

            <div className="min-w-0 flex-1 -mt-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-bold text-navy tabular-nums">
                  {formatMoney(h.pricePerGallon)}
                </span>
                <span className="text-xs text-text-muted">/{h.unit}</span>

                {i === 0 && <Badge variant="success">Current</Badge>}

                {delta != null && delta !== 0 && !unitChanged && (
                  <Badge variant={up ? 'warn' : 'success'}>
                    <Icon name={up ? 'warning' : 'check'} size={11} />
                    {formatMoneyDelta(delta)}
                    {pct ? ` · ${pct}` : ''}
                  </Badge>
                )}

                {unitChanged && (
                  <Badge variant="danger">
                    <Icon name="warning" size={11} /> unit {prev.unit} → {h.unit}
                  </Badge>
                )}
              </div>

              <div className="text-xs text-text-muted mt-1">
                {formatDateTime(h.effectiveDate)}
                {h.changedBy && (
                  <>
                    {' · by '}
                    <span className="text-text-slate font-medium">{h.changedBy}</span>
                  </>
                )}
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
