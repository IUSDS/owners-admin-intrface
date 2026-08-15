/**
 * Recompute dialog — confirm → running → result, for all three scopes.
 *
 * These endpoints are synchronous with no progress feed, so the running state
 * is deliberately blocking: an indeterminate bar, an elapsed timer, and no
 * cancel button. Aborting the fetch would not stop the server, and a cancel
 * that doesn't cancel is worse than no cancel at all.
 */
import { useEffect, useState } from 'react'
import Modal from '../../../components/ui/Modal.jsx'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import { Input } from '../../../components/ui/Input.jsx'
import RecomputeResult from './RecomputeResult.jsx'
import { recomputeAll, recomputeBooking, recomputeOwner } from '../../../api/finance.js'
import { useFinanceConfig } from '../../../context/FinanceConfigContext.jsx'

const CONFIRM_PHRASE = 'RECOMPUTE'

const SCOPES = {
  all: {
    title: 'Recompute all finance',
    cta: 'Recompute everything',
    typed: true,
    blurb:
      'This recalculates the finance breakdown for every booking of every active owner. It overwrites existing snapshots and cannot be undone. It runs synchronously with no progress reporting, so there is no way to tell how far along it is.',
  },
  owner: {
    title: 'Recompute owner finance',
    cta: 'Recompute owner',
    typed: false,
    blurb: 'This recalculates every booking linked to this owner and overwrites their existing snapshots.',
  },
  booking: {
    title: 'Recompute booking finance',
    cta: 'Recompute booking',
    typed: false,
    blurb:
      'This recalculates this booking using the current rules, fuel price and any per-booking overrides.',
  },
}

function useElapsed(running) {
  const [seconds, setSeconds] = useState(0)

  // Reset on the running edge during render rather than in an effect.
  const [prevRunning, setPrevRunning] = useState(running)
  if (running !== prevRunning) {
    setPrevRunning(running)
    setSeconds(0)
  }

  useEffect(() => {
    if (!running) return
    const start = Date.now()
    const id = setInterval(() => {
      setSeconds(Math.floor((Date.now() - start) / 1000))
    }, 1000)
    return () => clearInterval(id)
  }, [running])

  return seconds
}

export default function RecomputeDialog({
  open,
  onClose,
  scope = 'all',
  ownerId,
  ownerName,
  bookingId,
  onDone,
}) {
  const cfg = SCOPES[scope] || SCOPES.all
  const { markRecomputed } = useFinanceConfig()

  const [phase, setPhase] = useState('confirm') // 'confirm' | 'running' | 'done'
  const [typed, setTyped] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const elapsed = useElapsed(phase === 'running')

  // Start each opening from a clean confirm step — a stale result or typed
  // phrase must never carry over into the next run.
  const [prevOpen, setPrevOpen] = useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setPhase('confirm')
      setTyped('')
      setResult(null)
      setError('')
    }
  }

  const canStart = !cfg.typed || typed.trim() === CONFIRM_PHRASE

  async function start() {
    setPhase('running')
    setError('')
    try {
      const res =
        scope === 'all'
          ? await recomputeAll()
          : scope === 'owner'
            ? await recomputeOwner(ownerId)
            : await recomputeBooking(bookingId)

      setResult(res)
      setPhase('done')
      // Clears the staleness banner. Recorded locally — the API has no such field.
      markRecomputed()
      onDone?.(res)
    } catch (err) {
      setError(
        err?.message ||
          'The recompute request failed. The server may have completed the work anyway — refresh before retrying.'
      )
      setPhase('confirm')
    }
  }

  const scopeLabel =
    scope === 'owner'
      ? ownerName || 'this owner'
      : scope === 'booking'
        ? `booking #${bookingId}`
        : 'all active owners'

  return (
    <Modal
      open={open}
      // Not closable mid-run: the request is in flight and unstoppable.
      onClose={phase === 'running' ? () => {} : onClose}
      title={cfg.title}
      size="lg"
    >
      {phase === 'running' ? (
        <div className="py-6 text-center" aria-busy="true">
          <Icon name="refresh" size={32} className="animate-spin text-navy mx-auto" />
          <div className="mt-4 font-semibold text-navy">Recomputing {scopeLabel}…</div>
          <div className="mt-1 text-sm text-text-muted">
            This can take a while. Please don&rsquo;t close this tab.
          </div>
          <div className="mt-4 h-1.5 w-full max-w-xs mx-auto rounded-full bg-divider-blue overflow-hidden">
            <div className="h-full w-1/3 bg-navy rounded-full animate-pulse" />
          </div>
          <div className="mt-3 text-xs text-text-muted tabular-nums" role="status" aria-live="polite">
            {elapsed}s elapsed
          </div>
        </div>
      ) : phase === 'done' ? (
        <div className="space-y-4">
          <RecomputeResult result={result} />
          <div className="flex justify-end">
            <Button variant="primary" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 px-3 py-2 rounded-xl bg-status-offline/10 text-status-offline text-sm"
            >
              <Icon name="warning" size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div
            className={[
              'flex items-start gap-3 rounded-xl px-3.5 py-3 border',
              cfg.typed
                ? 'bg-status-offline/5 border-status-offline/30'
                : 'bg-shell/60 border-divider-blue/60',
            ].join(' ')}
          >
            <Icon
              name={cfg.typed ? 'warning' : 'info'}
              size={18}
              className={`shrink-0 mt-0.5 ${cfg.typed ? 'text-status-offline' : 'text-navy'}`}
            />
            <div className="text-sm text-text-slate">
              <p>{cfg.blurb}</p>
              {scope !== 'all' && (
                <p className="mt-1">
                  Scope: <span className="font-semibold text-navy">{scopeLabel}</span>
                </p>
              )}
            </div>
          </div>

          {/* Confirmed by the backend team: every recompute path reloads and
              re-applies overrides, and never updates or deletes them. */}
          <div className="flex items-start gap-2 rounded-xl bg-status-available/5 border border-status-available/30 px-3.5 py-3">
            <Icon name="check" size={18} className="text-status-available shrink-0 mt-0.5" />
            <p className="text-sm text-text-slate">
              Per-booking overrides are <span className="font-semibold">preserved</span>. They
              are re-applied ahead of the global rules, not cleared.
            </p>
          </div>

          {cfg.typed && (
            <Input
              label={`Type ${CONFIRM_PHRASE} to continue`}
              value={typed}
              autoComplete="off"
              spellCheck={false}
              placeholder={CONFIRM_PHRASE}
              onChange={(e) => setTyped(e.target.value)}
            />
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button variant={cfg.typed ? 'danger' : 'primary'} onClick={start} disabled={!canStart}>
              <Icon name="refresh" size={16} /> {cfg.cta}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
