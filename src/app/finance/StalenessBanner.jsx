/**
 * "Existing bookings still use the old figures" banner.
 *
 * This is the connective tissue of the finance module: config edits are not
 * retroactive, and only a recompute applies them. A finance UI that lets you
 * change a revenue share without saying that out loud is actively misleading.
 *
 * The signal is a client-side heuristic (rule updated_at vs. a locally recorded
 * last-recompute time) and says so — the API exposes no last-recompute field.
 */
import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import RecomputeDialog from './recompute/RecomputeDialog.jsx'
import { useFinanceConfig } from '../../context/FinanceConfigContext.jsx'
import { formatDateTime } from '../../lib/format.js'

export default function StalenessBanner({ className = '' }) {
  const { isStale, staleRules, lastRecomputeAt } = useFinanceConfig()
  const [open, setOpen] = useState(false)

  if (!isStale) return null

  const n = staleRules.length

  return (
    <>
      <div
        className={[
          'flex flex-wrap items-start gap-3 rounded-2xl bg-status-trip/10 border border-status-trip/30 px-4 py-3',
          className,
        ].join(' ')}
      >
        <Icon name="warning" size={18} className="text-status-trip shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-navy text-sm">
            {n} rule{n === 1 ? '' : 's'} changed since the last recompute
          </div>
          <div className="text-sm text-text-slate mt-0.5">
            Existing bookings still use the old figures. Recompute to apply the current
            configuration to saved snapshots.
          </div>
          <div className="text-xs text-text-muted mt-1">
            {lastRecomputeAt
              ? `Last recompute ${formatDateTime(lastRecomputeAt)} · recorded locally in this browser`
              : 'No recompute recorded in this browser yet'}
          </div>
        </div>
        <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
          <Icon name="refresh" size={14} /> Recompute all
        </Button>
      </div>

      <RecomputeDialog open={open} onClose={() => setOpen(false)} scope="all" />
    </>
  )
}
