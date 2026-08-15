/**
 * Reusable confirmation dialog with tiered friction.
 *
 *   variant="default"  one click to confirm      (routine edits)
 *   variant="danger"   red confirm button        (deletes, deactivations)
 *   variant="typed"    must type a phrase first  (global recompute, unit change)
 *
 * Uniform friction on every action trains people to click through it, so the
 * high-risk paths are the only ones that get the typed gate.
 */
import { useState } from 'react'
import Modal from './Modal.jsx'
import Button from './Button.jsx'
import Icon from './Icon.jsx'
import { Input } from './Input.jsx'

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  /** Short statement of what will happen. Say the blast radius out loud. */
  message,
  /** Optional rich body rendered under the message (diffs, impact previews). */
  children,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  /** Required for variant="typed" — the exact phrase the admin must type. */
  confirmPhrase = 'CONFIRM',
  /**
   * Describes the phrase without printing it, e.g. "Type the batch number to
   * continue". Printing the phrase next to its own input turns the typed gate
   * into transcription, which is exactly the reflex it exists to break.
   */
  phraseHint = '',
  /**
   * Blocks confirm on caller-side validity (an empty payment reference, an
   * unselected option). Without it, a correctly-typed phrase can enable an
   * irreversible action over incomplete input.
   */
  confirmDisabled = false,
  /** Explains `confirmDisabled` to keyboard and screen-reader users. */
  confirmDisabledReason = '',
  busy = false,
  error = '',
}) {
  const [typed, setTyped] = useState('')

  // Clear the typed phrase whenever the dialog opens or closes. Adjusting state
  // during render (rather than in an effect) avoids a cascading re-render.
  const [prevOpen, setPrevOpen] = useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    setTyped('')
  }

  const isTyped = variant === 'typed'
  const isDanger = variant === 'danger' || isTyped
  // Compared case-insensitively and trimmed: the gate exists to force a
  // deliberate read of the phrase, not to test capital-letter accuracy on a
  // string like "PB-C71711616DF8".
  const phraseOk = !isTyped || typed.trim().toLowerCase() === String(confirmPhrase).trim().toLowerCase()
  const canConfirm = !busy && !confirmDisabled && phraseOk

  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} title={title} size="md">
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

        {message && (
          <div
            className={[
              'flex items-start gap-3 rounded-xl px-3.5 py-3 border',
              isDanger
                ? 'bg-status-offline/5 border-status-offline/30'
                : 'bg-shell/60 border-divider-blue/60',
            ].join(' ')}
          >
            <Icon
              name={isDanger ? 'warning' : 'info'}
              size={18}
              className={`shrink-0 mt-0.5 ${isDanger ? 'text-status-offline' : 'text-navy'}`}
            />
            <p className="text-sm text-text-slate">{message}</p>
          </div>
        )}

        {children}

        {isTyped && (
          <Input
            label={phraseHint || `Type ${confirmPhrase} to continue`}
            value={typed}
            autoComplete="off"
            spellCheck={false}
            disabled={busy}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={phraseHint ? '' : confirmPhrase}
          />
        )}

        <div className="flex flex-col items-end gap-1.5 pt-1">
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
              {cancelLabel}
            </Button>
            <Button
              type="button"
              variant={isDanger ? 'danger' : 'primary'}
              onClick={onConfirm}
              disabled={busy}
              disabledReason={
                busy ? '' : confirmDisabled ? confirmDisabledReason || 'Complete the form above to continue.' : !phraseOk ? 'Type the requested phrase to continue.' : ''
              }
            >
              {busy && <Icon name="refresh" size={16} className="animate-spin" />}
              {confirmLabel}
            </Button>
          </div>
          {!canConfirm && !busy && confirmDisabled && confirmDisabledReason && (
            <p role="status" className="text-xs text-text-muted">
              {confirmDisabledReason}
            </p>
          )}
        </div>
      </div>
    </Modal>
  )
}
