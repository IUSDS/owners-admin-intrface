/**
 * The active fuel price, at display scale.
 *
 * Fuel sits a notch above the other rules — it feeds fuel_cost on every single
 * booking — so it gets the gradient treatment rather than another rule card.
 */
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import { formatMoney } from '../../../lib/money.js'
import { formatDateTime } from '../../../lib/format.js'

export default function FuelHeroCard({ fuel, latestHistory, onEdit }) {
  return (
    <div className="rounded-2xl p-5 bg-hero text-white shadow-elev">
      <div className="flex items-start justify-between gap-3">
        <div className="text-white/80 text-sm font-medium">Active fuel price</div>
        {!fuel.isActive && <Badge variant="muted">Inactive</Badge>}
      </div>

      <div className="mt-3 flex items-baseline gap-1">
        <span className="text-4xl font-bold tabular-nums">
          {formatMoney(fuel.pricePerGallon)}
        </span>
        <span className="text-base text-white/75">/{fuel.unit}</span>
      </div>

      <dl className="mt-4 space-y-1.5 text-xs text-white/75">
        <div className="flex justify-between gap-3">
          <dt>Effective since</dt>
          <dd className="text-white font-medium">
            {formatDateTime(fuel.updatedAt) || '—'}
          </dd>
        </div>
        {latestHistory?.changedBy && (
          <div className="flex justify-between gap-3">
            <dt>Changed by</dt>
            <dd className="text-white font-medium">{latestHistory.changedBy}</dd>
          </div>
        )}
      </dl>

      <Button variant="secondary" className="mt-4 w-full" onClick={onEdit}>
        <Icon name="edit" size={16} /> Update fuel price
      </Button>

      <p className="mt-3 text-[11px] text-white/70 leading-relaxed">
        Fuel cost is this price × the booking&rsquo;s gallons, so a change here moves every
        booking&rsquo;s payout on the next recompute.
      </p>
    </div>
  )
}
