/**
 * The always-visible answer to "what is the engine set to right now?".
 *
 * Rendered by FinanceLayout so it persists across every finance tab — the
 * values you are about to change are never more than a glance away.
 */
import { Card } from '../../components/ui/Card.jsx'
import Icon from '../../components/ui/Icon.jsx'
import { useFinanceConfig } from '../../context/FinanceConfigContext.jsx'
import { formatMoney, formatRuleValue } from '../../lib/money.js'
import { describeRule, sortRules } from './rules/ruleRegistry.js'

/** Rules worth pinning to the strip, in pipeline order. */
const PINNED = [
  'discount.default_percentage',
  'processing_fee.percentage',
  'revenue_share.kokomo_percentage',
  'staff.default_amount',
  'marina.commons_charge',
]

function Chip({ label, value, muted }) {
  return (
    <div className="flex items-baseline gap-1.5 min-w-0">
      <span className="text-[11px] uppercase tracking-wide text-text-muted truncate">{label}</span>
      <span
        className={[
          'text-sm font-bold tabular-nums',
          muted ? 'text-text-placeholder line-through' : 'text-navy',
        ].join(' ')}
      >
        {value}
      </span>
    </div>
  )
}

export default function LiveConfigStrip() {
  const { rules, fuelSettings, loading, error } = useFinanceConfig()

  if (error) return null

  const pinned = sortRules(rules.filter((r) => PINNED.includes(r.key)))

  return (
    <Card className="!p-3.5 mb-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-text-muted">
          <Icon name="spark" size={13} className="text-navy" />
          Active configuration
        </span>

        {loading ? (
          <span className="text-sm text-text-muted inline-flex items-center gap-2">
            <Icon name="refresh" size={14} className="animate-spin" /> Loading rules…
          </span>
        ) : (
          <>
            {pinned.map((r) => (
              <Chip
                key={r.key}
                label={describeRule(r.key).label}
                value={formatRuleValue(r.value, r.type)}
                muted={!r.isActive}
              />
            ))}
            <Chip
              label="Fuel"
              value={
                fuelSettings
                  ? `${formatMoney(fuelSettings.pricePerGallon)}/${fuelSettings.unit}`
                  : 'not set'
              }
              muted={!fuelSettings}
            />
            {pinned.some((r) => !r.isActive) && (
              <span className="text-[11px] text-text-muted inline-flex items-center gap-1">
                <Icon name="info" size={12} /> struck-through rules are inactive
              </span>
            )}
          </>
        )}
      </div>
    </Card>
  )
}
