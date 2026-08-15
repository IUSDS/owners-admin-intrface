/**
 * The batch's history, from its own audit fields.
 *
 * Two honesty constraints shape this:
 *  - The API records no `submitted_by`/`submitted_at`, so the "Submitted" step
 *    is inferred from the batch having moved past draft and is labelled as
 *    inferred rather than given a fabricated time.
 *  - Cancel and reopen are single-slot fields, so a batch taken round the loop
 *    twice shows only the latest cycle. The list says so instead of implying
 *    it is the whole history.
 */
import Icon from '../../components/ui/Icon.jsx'
import { buildTimeline } from './payoutStatus.js'
import { formatDateTime } from '../../lib/format.js'

export default function PayoutTimeline({ batch }) {
  const steps = buildTimeline(batch)
  const looped = Boolean(batch?.cancelledAt || batch?.reopenedAt)

  return (
    <div>
      <ol className="space-y-3">
        {steps.map((s) => (
          <li key={s.key} className="flex gap-3">
            <span
              className={[
                'h-7 w-7 shrink-0 rounded-full flex items-center justify-center mt-0.5',
                s.done ? 'bg-chip text-navy' : 'bg-shell text-text-muted',
              ].join(' ')}
            >
              <Icon name={s.done ? 'check' : 'clock'} size={14} />
            </span>
            <div className="min-w-0 flex-1">
              <div className={s.done ? 'text-sm text-navy font-medium' : 'text-sm text-text-muted'}>
                {s.label}
                {!s.done && <span className="sr-only"> — not yet</span>}
              </div>
              <div className="text-xs text-text-muted">
                {s.at ? (
                  <>
                    {formatDateTime(s.at)}
                    {s.by && <> · {s.by}</>}
                  </>
                ) : s.done && s.inferred ? (
                  'Time not recorded by the API'
                ) : s.done ? (
                  s.by || '—'
                ) : (
                  'Pending'
                )}
              </div>
              {s.note && <div className="text-xs text-text-slate mt-1 break-words">{s.note}</div>}
            </div>
          </li>
        ))}
      </ol>

      {looped && (
        <p className="text-xs text-text-muted mt-4 pt-3 border-t border-divider-blue/60">
          Only the most recent cancellation and reopening are recorded. Earlier cycles, if any, are
          not kept by the API.
        </p>
      )}
    </div>
  )
}
