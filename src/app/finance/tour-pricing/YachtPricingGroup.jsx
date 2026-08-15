/**
 * All tour pricing for one yacht.
 *
 * Grouped by yacht because that's the unit an admin reprices — a flat table
 * across the fleet buries the fact that each yacht carries several tour types
 * at different points.
 */
import { Link } from 'react-router-dom'
import { Card } from '../../../components/ui/Card.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import TourPricingRow from './TourPricingRow.jsx'
import { formatMoney } from '../../../lib/money.js'

export default function YachtPricingGroup({ group, unpriced = [], onSaved, onError }) {
  const prices = group.rows.map((r) => r.kcPrice).filter((v) => v != null)
  const min = prices.length ? Math.min(...prices) : null
  const max = prices.length ? Math.max(...prices) : null

  return (
    <Card className="!p-0 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 border-b border-divider-blue bg-shell/40">
        <div className="flex items-center gap-3 min-w-0">
          <span className="h-9 w-9 rounded-xl bg-chip text-navy flex items-center justify-center shrink-0">
            <Icon name="anchor" size={18} />
          </span>
          <div className="min-w-0">
            <Link
              to={`/yachts/${group.yachtId}`}
              className="font-semibold text-navy hover:underline truncate block"
            >
              {group.yachtName}
            </Link>
            <div className="text-xs text-text-muted flex items-center gap-2">
              <span>
                {group.rows.length} tour type{group.rows.length === 1 ? '' : 's'} priced
              </span>
              {unpriced.length > 0 && (
                <span className="inline-flex items-center gap-1 text-status-trip font-medium">
                  <Icon name="warning" size={11} />
                  {unpriced.length} unpriced
                </span>
              )}
            </div>
          </div>
        </div>

        {min != null && (
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wide text-text-muted">
              KC price range
            </div>
            <div className="text-sm font-semibold text-navy tabular-nums">
              {min === max ? formatMoney(min) : `${formatMoney(min)} – ${formatMoney(max)}`}
            </div>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">Tour pricing for {group.yachtName}</caption>
          <thead>
            <tr className="text-left text-text-muted border-b border-divider-blue">
              <th scope="col" className="px-4 py-2.5 font-medium uppercase text-[11px] tracking-wide">
                Tour type
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium uppercase text-[11px] tracking-wide">
                KYC points
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium uppercase text-[11px] tracking-wide">
                $ / point
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium uppercase text-[11px] tracking-wide">
                KC price
              </th>
              <th scope="col" className="px-4 py-2.5 font-medium uppercase text-[11px] tracking-wide text-right">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {group.rows.map((row) => (
              <TourPricingRow key={row.id} row={row} onSaved={onSaved} onError={onError} />
            ))}

            {/* Tour types this yacht offers with no pricing configured. There is
                no create endpoint, so these are read-only signals, not rows to
                fill in from here. */}
            {unpriced.map((u) => (
              <tr key={u.tourTypeId} className="border-b border-divider-blue/40 bg-status-trip/5">
                <td className="px-4 py-3 text-text-slate font-medium">{u.tourTypeName}</td>
                <td className="px-4 py-3 text-text-placeholder">—</td>
                <td className="px-4 py-3 text-text-placeholder">—</td>
                <td className="px-4 py-3 text-text-placeholder">—</td>
                <td className="px-4 py-3 text-right">
                  <span className="inline-flex items-center gap-1.5 text-xs text-status-trip font-medium">
                    <Icon name="warning" size={12} /> Not priced
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
