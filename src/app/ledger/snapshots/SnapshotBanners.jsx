/**
 * Snapshot status banners, in priority order.
 *
 * The point of this screen is to explain a payout, so a blocked calculation has
 * to arrive as a *next action*, not a status string. An unresolvable owner is
 * the common case in the reference data, and the fix lives on the yacht page —
 * so the banner links there rather than leaving a dead end.
 */
import { Link } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import { formatDateTime } from '../../../lib/format.js'

function Banner({ tone = 'warn', icon = 'warning', title, children, action }) {
  const tones = {
    warn: 'bg-status-trip/10 border-status-trip/30 text-status-trip',
    danger: 'bg-status-offline/10 border-status-offline/30 text-status-offline',
    info: 'bg-card-tint border-border-blue/30 text-navy',
  }
  return (
    <div className={`flex flex-wrap items-start gap-3 rounded-2xl border px-4 py-3 ${tones[tone]}`}>
      <Icon name={icon} size={18} className="shrink-0 mt-0.5" />
      <div className="min-w-0 flex-1">
        <div className="font-semibold text-navy text-sm">{title}</div>
        <div className="text-sm text-text-slate mt-0.5">{children}</div>
      </div>
      {action}
    </div>
  )
}

export default function SnapshotBanners({ snapshot }) {
  const cur = snapshot.current
  if (!cur) return null

  const banners = []

  if (cur.ownerMappingMissing) {
    banners.push(
      <Banner
        key="owner"
        tone="danger"
        title="Owner could not be resolved for this booking"
        action={
          snapshot.yachtId ? (
            <Link to={`/yachts/${snapshot.yachtId}`}>
              <Button variant="primary" size="sm">
                <Icon name="anchor" size={14} /> Assign owner
              </Button>
            </Link>
          ) : null
        }
      >
        {cur.ownerMappingMessage ||
          'No ownership record covers this booking’s date, so the payout cannot be attributed.'}
      </Banner>
    )
  }

  if (cur.requiresAdminFlag) {
    banners.push(
      <Banner key="flag" tone="warn" title="This booking needs admin attention">
        {cur.adminMessage || 'The finance engine flagged this snapshot for review.'}
      </Banner>
    )
  }

  if (snapshot.isFirstSnapshot) {
    banners.push(
      <Banner key="first" tone="info" icon="info" title="First snapshot">
        There is no previous calculation to compare against yet, so no changes are listed below.
      </Banner>
    )
  }

  // Data-integrity notes. A snapshot screen exists precisely to expose these
  // rather than render them as if they were fine.
  const negativeHours = cur.hours != null && cur.hours < 0
  const yachtMismatch =
    cur.bookingRow?.raw?.yacht_id && snapshot.yachtId && cur.bookingRow.raw.yacht_id !== snapshot.yachtId

  if (negativeHours || yachtMismatch) {
    banners.push(
      <Banner key="integrity" tone="warn" icon="warning" title="Source data looks inconsistent">
        <ul className="list-disc pl-4 space-y-0.5">
          {negativeHours && (
            <li>
              Duration is <span className="font-medium tabular-nums">{cur.hours} hours</span> —{' '}
              the booking ends ({formatDateTime(cur.endAt)}) before it starts (
              {formatDateTime(cur.startAt)}).
            </li>
          )}
          {yachtMismatch && (
            <li>
              The snapshot's yacht differs from the yacht on the source booking row. Figures were
              computed against{' '}
              <span className="font-mono text-xs">{snapshot.yachtId}</span>.
            </li>
          )}
        </ul>
      </Banner>
    )
  }

  if (banners.length === 0) return null
  return <div className="space-y-3 mb-5">{banners}</div>
}
