/**
 * The finance breakdown, with Current · Previous · Diff.
 *
 * Every figure here is the server's. No subtotal is derived client-side: the
 * two documented samples do not share a formula for `total_owed_to_owner`
 * (plan Q14), so any number this screen computed itself would be a guess
 * wearing the same styling as a fact.
 *
 * Line visuals mirror BookingDetailPage's finance tab deliberately — the same
 * figure should look the same wherever an admin meets it.
 */
import SegmentedControl from '../../../components/ui/SegmentedControl.jsx'
import { Card, CardHeader } from '../../../components/ui/Card.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import { formatMoney, formatMoneyDelta } from '../../../lib/money.js'
import { formatDateTime } from '../../../lib/format.js'
import { COST_LINES, PAYOUT_LINES, deltaTone } from './snapshotFields.js'

const MODES = [
  { value: 'diff', label: 'Diff' },
  { value: 'current', label: 'Current' },
  { value: 'previous', label: 'Previous' },
]

function Line({ line, current, previous, mode }) {
  const cur = current?.[line.key]
  const prev = previous?.[line.key]
  const delta = cur != null && prev != null ? cur - prev : null
  const changed = delta != null && Math.abs(delta) > 0.005

  const showDiff = mode === 'diff' && previous != null
  const value = mode === 'previous' ? prev : cur
  const tone = deltaTone(line.key, delta)
  const toneCls =
    tone === 'up' ? 'text-status-available' : tone === 'down' ? 'text-status-offline' : 'text-text-muted'

  return (
    <div
      className={[
        'flex items-center justify-between gap-4 py-2.5 text-sm',
        line.highlight ? 'mt-1 pt-3 border-t-2 border-navy/50' : 'border-b border-divider-blue/40',
        changed && showDiff ? 'bg-status-trip/5 -mx-2 px-2 rounded-lg' : '',
      ].join(' ')}
    >
      <span
        className={[
          'flex items-center gap-1.5 min-w-0',
          line.strong ? 'text-navy font-semibold' : 'text-text-muted',
        ].join(' ')}
      >
        <span className="truncate">{line.label}</span>
        {changed && showDiff && (
          <Badge variant="warn">
            <Icon name="spark" size={9} /> changed
          </Badge>
        )}
      </span>

      {showDiff ? (
        <span className="flex items-center gap-2.5 shrink-0 tabular-nums">
          <span className="text-text-placeholder">{formatMoney(prev, { dash: true })}</span>
          <Icon name="arrowRight" size={12} className="text-text-muted" />
          <span
            className={[
              line.strong ? 'text-navy font-bold text-base' : 'text-text-slate font-medium',
            ].join(' ')}
          >
            {formatMoney(cur, { dash: true })}
          </span>
          <span className={`w-20 text-right font-semibold ${changed ? toneCls : 'text-text-placeholder'}`}>
            {changed ? formatMoneyDelta(delta) : '—'}
          </span>
        </span>
      ) : (
        <span
          className={[
            'tabular-nums shrink-0',
            line.strong ? 'text-navy font-bold text-base' : 'text-text-slate font-medium',
            line.negative && value ? '!text-status-offline' : '',
          ].join(' ')}
        >
          {line.negative && value ? `− ${formatMoney(value)}` : formatMoney(value, { dash: true })}
        </span>
      )}
    </div>
  )
}

export default function SnapshotBreakdown({ snapshot, mode, onModeChange }) {
  const { current, previous } = snapshot
  const hasPrevious = Boolean(previous)
  const effectiveMode = mode === 'diff' && !hasPrevious ? 'current' : mode

  if (!current) return null

  const side = effectiveMode === 'previous' ? previous : current

  return (
    <Card>
      <CardHeader
        title="Finance breakdown"
        subtitle={
          effectiveMode === 'diff'
            ? 'Previous → current, with the movement on each line.'
            : effectiveMode === 'previous'
              ? 'The calculation as it stood before the last recompute.'
              : 'The latest saved calculation for this booking.'
        }
        action={
          <SegmentedControl
            ariaLabel="Comparison mode"
            value={effectiveMode}
            onChange={onModeChange}
            options={MODES.map((m) => ({
              ...m,
              disabled: m.value !== 'current' && !hasPrevious,
            }))}
          />
        }
      />

      <div className="flex items-start gap-2 rounded-xl bg-shell/60 border border-divider-blue/60 px-3.5 py-2.5 mb-4">
        <Icon name="info" size={15} className="text-navy shrink-0 mt-0.5" />
        <p className="text-xs text-text-slate">
          Every figure is exactly as the finance engine saved it. Nothing on this screen is
          recalculated in the browser.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-10">
        <div>
          {COST_LINES.map((line) => (
            <Line
              key={line.key}
              line={line}
              current={current}
              previous={previous}
              mode={effectiveMode}
            />
          ))}
        </div>
        <div>
          {PAYOUT_LINES.map((line) => (
            <Line
              key={line.key}
              line={line}
              current={current}
              previous={previous}
              mode={effectiveMode}
            />
          ))}
        </div>
      </div>

      {/* Schedule context — kept out of the money column on purpose. */}
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-4 border-t border-divider-blue/40">
        {[
          ['Starts', formatDateTime(side?.startAt)],
          ['Ends', formatDateTime(side?.endAt)],
          ['Hours', side?.hours != null ? side.hours : '—'],
          ['Source', side?.bookingSource || '—'],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-[11px] uppercase tracking-wide text-text-muted">{label}</dt>
            <dd
              className={[
                'mt-0.5 text-sm font-medium tabular-nums',
                label === 'Hours' && side?.hours < 0 ? 'text-status-offline' : 'text-text-slate',
              ].join(' ')}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
