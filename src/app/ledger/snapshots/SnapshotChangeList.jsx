/**
 * "What changed" — the hero of the snapshot screen.
 *
 * A snapshot's value is the diff, not the values: this is what a recompute
 * actually moved. Every row states direction three ways (sign, arrow glyph,
 * tone) so it never depends on colour alone.
 */
import Icon from '../../../components/ui/Icon.jsx'
import { Card, CardHeader } from '../../../components/ui/Card.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import { formatMoney, formatMoneyDelta, formatPercentChange } from '../../../lib/money.js'
import { deltaTone, fieldLabel } from './snapshotFields.js'

function ChangeRow({ change }) {
  const tone = deltaTone(change.field, change.delta)
  const rose = change.delta != null && change.delta > 0

  const toneCls =
    tone === 'up' ? 'text-status-available' : tone === 'down' ? 'text-status-offline' : 'text-text-slate'

  const pct = formatPercentChange(change.previousValue, change.currentValue)

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 py-3 border-b border-divider-blue/40 last:border-b-0">
      <span className="text-sm font-medium text-navy min-w-0">{fieldLabel(change.field)}</span>

      <span className="flex items-center gap-2.5 text-sm tabular-nums">
        <span className="text-text-placeholder">
          {change.previousValue != null ? formatMoney(change.previousValue) : change.previousRaw ?? '—'}
        </span>
        <Icon name="arrowRight" size={13} className="text-text-muted shrink-0" />
        <span className="font-semibold text-navy">
          {change.currentValue != null ? formatMoney(change.currentValue) : change.currentRaw ?? '—'}
        </span>

        {change.delta != null && change.delta !== 0 && (
          <span className={`inline-flex items-center gap-1 font-semibold ${toneCls}`}>
            <span aria-hidden="true">{rose ? '▲' : '▼'}</span>
            {formatMoneyDelta(change.delta)}
            {pct && <span className="text-xs font-normal opacity-80">({pct})</span>}
          </span>
        )}
      </span>
    </li>
  )
}

export default function SnapshotChangeList({ snapshot }) {
  const changes = snapshot.changedFields ?? []

  return (
    <Card lifted>
      <CardHeader
        title="What changed"
        subtitle="Differences between the previous calculation and the current one."
        action={
          changes.length > 0 ? (
            <Badge variant="warn">
              {changes.length} field{changes.length === 1 ? '' : 's'}
            </Badge>
          ) : (
            <Badge variant="success">
              <Icon name="check" size={12} /> In sync
            </Badge>
          )
        }
      />

      {changes.length === 0 ? (
        <div className="flex items-start gap-2.5 rounded-xl bg-shell/60 border border-divider-blue/60 px-3.5 py-3">
          <Icon name="check" size={16} className="text-status-available shrink-0 mt-0.5" />
          <p className="text-sm text-text-slate">
            {snapshot.isFirstSnapshot
              ? 'This is the first snapshot for the booking, so there is nothing to compare it against.'
              : 'Nothing moved in the last recompute — the current calculation matches the previous one exactly.'}
          </p>
        </div>
      ) : (
        <ul>
          {changes.map((c) => (
            <ChangeRow key={c.field} change={c} />
          ))}
        </ul>
      )}
    </Card>
  )
}
