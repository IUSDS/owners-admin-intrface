/**
 * Add a credit or debit to a payout.
 *
 * `amount` is always a positive magnitude — the type carries the direction — so
 * the form takes an unsigned number and a two-way choice, and previews the
 * effect on the payout before it is written. There is no edit or delete
 * endpoint for an adjustment, and the dialog says so: the only correction is an
 * opposite entry, which is a materially different promise from "you can fix
 * this later".
 */
import { useState } from 'react'
import Modal from '../../components/ui/Modal.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import NumberField from '../../components/ui/NumberField.jsx'
import SegmentedControl from '../../components/ui/SegmentedControl.jsx'
import { Textarea } from '../../components/ui/Input.jsx'
import { formatMoney, parseDecimal } from '../../lib/money.js'

const TYPES = [
  { value: 'credit', label: 'Credit — pay more' },
  { value: 'debit', label: 'Debit — pay less' },
]

export default function PayoutAdjustmentModal({ open, onClose, batch, onSubmit, busy, error }) {
  const [type, setType] = useState('credit')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')

  // Clear the form whenever the dialog opens. Adjusting state during render
  // (rather than in an effect) avoids a cascading re-render — the same pattern
  // ConfirmDialog uses for its typed phrase.
  const [prevOpen, setPrevOpen] = useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    setType('credit')
    setAmount('')
    setReason('')
  }

  const parsed = parseDecimal(amount)
  const amountValid = parsed != null && parsed > 0
  const reasonValid = reason.trim().length >= 3

  // Labelled preview of the server's arithmetic, not a replacement for it.
  const projected =
    batch?.netPayout != null && amountValid
      ? batch.netPayout + (type === 'debit' ? -parsed : parsed)
      : null

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add adjustment"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            onClick={() => onSubmit({ adjustmentType: type, amount: parsed, reason: reason.trim() })}
            disabled={busy}
            disabledReason={
              busy
                ? ''
                : !amountValid
                  ? 'Enter an amount greater than zero.'
                  : !reasonValid
                    ? 'Give a reason — it is the only record of why this adjustment exists.'
                    : ''
            }
          >
            {busy && <Icon name="refresh" size={16} className="animate-spin" />}
            Add {type === 'debit' ? 'debit' : 'credit'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <div role="alert" className="rounded-xl px-3 py-2 bg-status-offline/10 text-status-offline text-sm">
            {error}
          </div>
        )}

        <div>
          <span className="block text-xs font-medium text-text-muted mb-1">Type</span>
          <SegmentedControl
            value={type}
            onChange={setType}
            options={TYPES}
            ariaLabel="Adjustment type"
          />
        </div>

        <NumberField
          label="Amount"
          unit="currency"
          min={0}
          value={amount}
          onChange={setAmount}
          invalid={Boolean(amount) && !amountValid}
          hint={
            amount && !amountValid
              ? 'Enter a positive amount. Use the Debit option to reduce the payout.'
              : 'Always positive — the type above decides the direction.'
          }
        />

        <Textarea
          label="Reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Why is this adjustment being made?"
        />

        {projected != null && (
          <div className="rounded-xl bg-shell/60 px-3.5 py-3 text-sm">
            <div className="flex items-baseline justify-between">
              <span className="text-text-muted">Net payout now</span>
              <span className="tabular-nums text-text-slate">{formatMoney(batch.netPayout)}</span>
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-text-muted">After this adjustment</span>
              <span className="tabular-nums font-semibold text-navy">{formatMoney(projected)}</span>
            </div>
            <p className="text-[11px] text-text-muted mt-2">
              Preview only — the server recalculates and returns the authoritative total.
            </p>
          </div>
        )}

        <p className="flex items-start gap-2 text-xs text-text-muted">
          <Icon name="info" size={14} className="shrink-0 mt-0.5" />
          An adjustment cannot be edited or removed. A mistaken one is corrected by adding an
          opposite adjustment, and both stay on the record.
        </p>
      </div>
    </Modal>
  )
}
