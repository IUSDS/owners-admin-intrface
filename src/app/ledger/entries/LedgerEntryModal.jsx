/**
 * Create / edit a manual ledger entry.
 *
 * Two things this form has to be honest about:
 *
 *  1. `chargeable_cost` is what actually bills, and the backend has confirmed
 *     it does NOT derive it from srq × markup — it stores exactly what's sent.
 *     The base-cost/markup fields are informational only, so the "chargeable
 *     cost" preview here is purely a client-side convenience default, not a
 *     server-validated figure; the field stays fully editable.
 *  2. Entry type is the direction of the money. "Debit" and "credit" are not
 *     self-explanatory to everyone reading this screen, so the options say what
 *     they do to the owner rather than just naming themselves.
 */
import { useState } from 'react'
import Modal from '../../../components/ui/Modal.jsx'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import NumberField from '../../../components/ui/NumberField.jsx'
import { Input } from '../../../components/ui/Input.jsx'
import { Dropdown } from '../../../components/ui/Dropdown.jsx'
import { formatMoney, parseDecimal, validateNumber } from '../../../lib/money.js'
import { createLedgerEntry, updateLedgerEntry } from '../../../api/ledger.js'
import { estimateChargeable } from './categories.js'

const TYPE_OPTIONS = [
  { value: 'debit', label: 'Debit', hint: 'Reduces what the owner is owed' },
  { value: 'credit', label: 'Credit', hint: 'Increases what the owner is owed' },
]

// The <input type="date"> value ("YYYY-MM-DD") is already one of the
// confirmed-accepted formats — plain date, or ISO 8601 with Z/offset. No
// reformatting needed; an earlier version appended a fake " 00:00:00" here,
// which the backend now rejects with a 422.

/** "2026-07-22T12:23:44Z" or "2026-07-22 12:23:44" → "2026-07-22" for the date input. */
function toDateInput(value) {
  if (!value || String(value).startsWith('0000-00-00')) return ''
  return String(value).slice(0, 10)
}

export default function LedgerEntryModal({
  open,
  onClose,
  onSaved,
  /** null = create; an entry = edit. */
  entry = null,
  /** Prefilled + locked on create when opened from a booking. */
  bookingId: initialBookingId = '',
  yachtId: initialYachtId = '',
  lockBooking = false,
  /** Existing spellings, offered as suggestions — category is free text. */
  categorySuggestions = [],
}) {
  const isEdit = Boolean(entry)

  const [form, setForm] = useState(() => ({
    bookingId: entry?.bookingId ?? initialBookingId ?? '',
    yachtId: entry?.yachtId ?? initialYachtId ?? '',
    entryType: entry?.entryType || 'debit',
    expenseItem: entry?.expenseItem === '—' ? '' : entry?.expenseItem ?? '',
    category: entry?.category === '—' ? '' : entry?.category ?? '',
    srqCost: entry?.srqCost != null ? String(entry.srqCost) : '',
    markUpPercentage: entry?.markUpPercentage != null ? String(entry.markUpPercentage) : '0',
    chargeableCost: entry?.chargeableCost != null ? String(entry.chargeableCost) : '',
    expenseDate: toDateInput(entry?.expenseDate),
  }))
  const [chargeableTouched, setChargeableTouched] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (key) => (v) => setForm((f) => ({ ...f, [key]: v }))

  const estimate = estimateChargeable(
    parseDecimal(form.srqCost),
    parseDecimal(form.markUpPercentage)
  )

  // Until the admin edits it themselves, chargeable tracks the estimate — the
  // common case is "no markup", and making them retype the same number is noise.
  const chargeableValue = chargeableTouched
    ? form.chargeableCost
    : estimate != null
      ? String(estimate)
      : ''

  const srqError = validateNumber(form.srqCost, { min: 0, label: 'Base cost' })
  const chargeableError = validateNumber(chargeableValue, { min: 0, label: 'Chargeable cost' })
  const missingBooking = !isEdit && !String(form.bookingId).trim()
  const missingItem = !form.expenseItem.trim()

  const canSave =
    !saving && !srqError && !chargeableError && !missingBooking && !missingItem && form.category.trim()

  const drift =
    estimate != null && parseDecimal(chargeableValue) != null
      ? Math.abs(estimate - parseDecimal(chargeableValue)) > 0.005
      : false

  async function handleSave() {
    setSaving(true)
    setError('')
    try {
      const payload = {
        entryType: form.entryType,
        expenseItem: form.expenseItem.trim(),
        category: form.category.trim(),
        srqCost: parseDecimal(form.srqCost),
        markUpPercentage: parseDecimal(form.markUpPercentage) ?? 0,
        chargeableCost: parseDecimal(chargeableValue),
        expenseDate: form.expenseDate || undefined,
      }
      const saved = isEdit
        ? await updateLedgerEntry(entry.id, payload)
        : await createLedgerEntry({
            ...payload,
            bookingId: String(form.bookingId).trim(),
            yachtId: form.yachtId || undefined,
          })
      onSaved(saved)
    } catch (err) {
      setError(err?.message || 'Failed to save the ledger entry.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={saving ? () => {} : onClose}
      title={isEdit ? 'Edit ledger entry' : 'Add ledger entry'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={!canSave}>
            {saving && <Icon name="refresh" size={16} className="animate-spin" />}
            {isEdit ? 'Save changes' : 'Add entry'}
          </Button>
        </>
      }
    >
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

        {isEdit && (
          <div className="flex items-start gap-2 rounded-xl bg-shell/60 border border-divider-blue/60 px-3.5 py-2.5">
            <Icon name="info" size={15} className="text-navy shrink-0 mt-0.5" />
            <p className="text-xs text-text-slate">
              An entry can be corrected in place, but not moved between bookings — booking and
              yacht are fixed once the entry exists.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Booking ID"
            value={form.bookingId}
            onChange={(e) => set('bookingId')(e.target.value)}
            disabled={isEdit || lockBooking}
            placeholder="879992091613423040"
            inputMode="numeric"
            className="font-mono"
          />
          <Input
            label="Yacht ID (optional)"
            value={form.yachtId}
            onChange={(e) => set('yachtId')(e.target.value)}
            disabled={isEdit || lockBooking}
            placeholder="Resolved from the booking when blank"
            className="font-mono"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Dropdown
            label="Entry type"
            value={form.entryType}
            onChange={set('entryType')}
            options={TYPE_OPTIONS}
          />
          <Input
            label="Expense date"
            type="date"
            value={form.expenseDate}
            onChange={(e) => set('expenseDate')(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Item"
            value={form.expenseItem}
            onChange={(e) => set('expenseItem')(e.target.value)}
            placeholder="Ice, fuel top-up, cleaning…"
          />
          <div>
            <Input
              label="Category"
              value={form.category}
              onChange={(e) => set('category')(e.target.value)}
              placeholder="Incidentals"
              list="ledger-category-suggestions"
            />
            <datalist id="ledger-category-suggestions">
              {categorySuggestions.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            {categorySuggestions.length > 0 && (
              <p className="mt-1 text-[11px] text-text-muted">
                Free text — existing spellings are suggested as you type.
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <NumberField
            label="Base cost"
            unit="currency"
            value={form.srqCost}
            onChange={set('srqCost')}
            min={0}
            invalid={Boolean(form.srqCost && srqError)}
            hint={form.srqCost && srqError ? srqError : 'Informational only'}
          />
          <NumberField
            label="Markup"
            unit="percent"
            value={form.markUpPercentage}
            onChange={set('markUpPercentage')}
            min={0}
            hint="Informational only"
          />
          <NumberField
            label="Chargeable cost"
            unit="currency"
            value={chargeableValue}
            onChange={(v) => {
              setChargeableTouched(true)
              set('chargeableCost')(v)
            }}
            min={0}
            invalid={Boolean(chargeableValue && chargeableError)}
            hint={chargeableValue && chargeableError ? chargeableError : 'The only figure that bills'}
          />
        </div>

        {/* Calculated locally only — the backend stores chargeable cost exactly
            as sent and never derives it from base cost + markup. */}
        {estimate != null && (
          <div className="flex items-start gap-2 rounded-xl bg-card-tint px-3.5 py-2.5">
            <Icon name="info" size={15} className="text-navy shrink-0 mt-0.5" />
            <div className="text-xs text-text-slate">
              <span className="font-medium">
                {formatMoney(parseDecimal(form.srqCost))} + {parseDecimal(form.markUpPercentage) ?? 0}% ={' '}
                {formatMoney(estimate)}
              </span>{' '}
              <span className="text-text-muted">
                — a suggested chargeable cost from base cost + markup. Nothing recalculates this on
                the backend, so adjust it below if the real chargeable cost differs.
              </span>
              {drift && (
                <div className="mt-1 inline-flex items-center gap-1.5">
                  <Badge variant="warn">
                    <Icon name="warning" size={10} /> differs
                  </Badge>
                  <span>The chargeable cost below no longer matches this calculation.</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Direction restated in plain words at the point of decision. */}
        <div className="flex items-center gap-2 text-xs text-text-muted">
          <Icon name={form.entryType === 'credit' ? 'plus' : 'chevronDown'} size={14} />
          {form.entryType === 'credit'
            ? 'This entry increases what the owner is owed.'
            : 'This entry reduces what the owner is owed.'}
        </div>
      </div>
    </Modal>
  )
}
