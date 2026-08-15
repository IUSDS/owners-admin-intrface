/**
 * Chips for source data that cannot be right — see dataQuality.js for the
 * predicates and why they exist.
 *
 * Printing "−8726.00 hrs" next to "$0.00" as though both were ordinary values
 * makes the report look broken; printing an absolute value would hide a real
 * fault. So the fault is rendered as a fault, with the underlying numbers still
 * reachable in the title attribute.
 */
import Icon from '../../components/ui/Icon.jsx'
import { formatDateTime } from '../../lib/format.js'
import { hasNoFinance, isNegativeDuration } from './dataQuality.js'

function Chip({ tone = 'warn', icon = 'warning', children, title }) {
  const cls =
    tone === 'warn'
      ? 'bg-status-trip/15 text-status-trip'
      : 'bg-status-offline/15 text-status-offline'
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 px-2 h-5 rounded-full text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap ${cls}`}
    >
      <Icon name={icon} size={10} />
      {children}
    </span>
  )
}

export default function DataQualityChip({ row }) {
  const chips = []

  if (isNegativeDuration(row)) {
    chips.push(
      <Chip
        key="dates"
        tone="danger"
        title={`This booking starts after it ends — ${formatDateTime(row.startAt)} → ${formatDateTime(
          row.endAt
        )} (${row.hours} hours). Every report that groups by date will place it wrongly.`}
      >
        Check dates
      </Chip>
    )
  }

  if (hasNoFinance(row)) {
    chips.push(
      <Chip
        key="finance"
        title="The booking is settled but no finance has been calculated for it. Recompute the booking, or check that its yacht is mapped to an owner."
      >
        No finance
      </Chip>
    )
  }

  if (row?.requiresAdminFlag) {
    chips.push(
      <Chip
        key="flag"
        icon="flag"
        title={row.adminMessage || 'This booking is flagged for admin attention.'}
      >
        Flagged
      </Chip>
    )
  }

  if (chips.length === 0) return null
  return <span className="inline-flex flex-wrap items-center gap-1">{chips}</span>
}
