/**
 * Update the active fuel price and unit.
 *
 * A price change shows its absolute and percentage delta. A UNIT change is a
 * different animal — switching gallon → litre rescales every fuel calculation
 * in the system without the price number looking wrong — so it requires typed
 * confirmation.
 */
import { useMemo, useState } from 'react'
import Modal from '../../../components/ui/Modal.jsx'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import { Input } from '../../../components/ui/Input.jsx'
import { Dropdown } from '../../../components/ui/Dropdown.jsx'
import NumberField from '../../../components/ui/NumberField.jsx'
import { updateFuelSettings, createFuelSettings } from '../../../api/finance.js'
import {
  formatMoney,
  formatMoneyDelta,
  formatPercentChange,
  parseDecimal,
  validateNumber,
} from '../../../lib/money.js'

const BASE_UNITS = [
  { value: 'gallon', label: 'Gallon' },
  { value: 'liter', label: 'Liter' },
]

const CONFIRM_PHRASE = 'CONFIRM'

export default function FuelEditModal({ fuel, mode = 'update', onClose, onSaved }) {
  const isInit = mode === 'create'

  const [price, setPrice] = useState(fuel ? String(fuel.pricePerGallon ?? '') : '')
  const [unit, setUnit] = useState(fuel?.unit || 'gallon')
  const [typed, setTyped] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Keep an unrecognised existing unit selectable rather than silently dropping it.
  const unitOptions = useMemo(() => {
    const current = fuel?.unit
    if (current && !BASE_UNITS.some((u) => u.value === current)) {
      return [...BASE_UNITS, { value: current, label: current }]
    }
    return BASE_UNITS
  }, [fuel])

  const parsed = parseDecimal(price)
  const validation = validateNumber(price, { min: 0, label: 'Price' })

  const unitChanged = !isInit && fuel && unit !== fuel.unit
  const priceChanged = !isInit && fuel && parsed !== fuel.pricePerGallon
  const dirty = isInit ? parsed != null : priceChanged || unitChanged

  const delta = priceChanged ? parsed - fuel.pricePerGallon : null
  const pct = priceChanged ? formatPercentChange(fuel.pricePerGallon, parsed) : null

  const canSave =
    !saving && dirty && !validation && (!unitChanged || typed.trim() === CONFIRM_PHRASE)

  async function save() {
    setSaving(true)
    setError('')
    try {
      const payload = { pricePerGallon: parsed, unit }
      if (isInit) await createFuelSettings(payload)
      else await updateFuelSettings(payload)
      onSaved(payload)
    } catch (err) {
      setError(err?.message || 'Failed to save fuel settings.')
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={saving ? () => {} : onClose}
      title={isInit ? 'Initialise fuel pricing' : 'Update fuel price'}
      size="md"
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

        {isInit && (
          <div className="flex items-start gap-2 rounded-xl bg-shell/60 border border-divider-blue/60 px-3.5 py-3">
            <Icon name="info" size={16} className="text-navy shrink-0 mt-0.5" />
            <p className="text-sm text-text-slate">
              No fuel pricing exists yet. This creates the initial record — afterwards, all
              changes go through the normal update path.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <NumberField
            label={`Price per ${unit} *`}
            unit="currency"
            min={0}
            step="0.01"
            value={price}
            onChange={setPrice}
            invalid={Boolean(validation)}
            hint={validation}
            disabled={saving}
          />
          <Dropdown
            label="Unit"
            value={unit}
            onChange={setUnit}
            options={unitOptions}
            disabled={saving}
          />
        </div>

        {priceChanged && !unitChanged && (
          <div className="rounded-xl bg-card-tint px-3.5 py-3">
            <div className="text-[11px] uppercase tracking-wide text-text-muted">Change</div>
            <div className="flex items-center gap-2 mt-1 text-lg tabular-nums">
              <span className="text-text-placeholder line-through">
                {formatMoney(fuel.pricePerGallon)}
              </span>
              <Icon name="chevronRight" size={16} className="text-text-muted" />
              <span className="font-bold text-navy">{formatMoney(parsed)}</span>
              <Badge variant={delta > 0 ? 'warn' : 'success'}>
                {formatMoneyDelta(delta)}
                {pct ? ` · ${pct}` : ''}
              </Badge>
            </div>
          </div>
        )}

        {unitChanged && (
          <div className="flex items-start gap-2 rounded-xl bg-status-offline/5 border border-status-offline/30 px-3.5 py-3">
            <Icon name="warning" size={16} className="text-status-offline shrink-0 mt-0.5" />
            <p className="text-sm text-text-slate">
              You are changing the unit from{' '}
              <span className="font-semibold">{fuel.unit}</span> to{' '}
              <span className="font-semibold">{unit}</span>. Fuel cost is price × the
              booking&rsquo;s recorded volume, so this rescales{' '}
              <span className="font-semibold">every</span> fuel calculation in the system —
              not just the price shown here.
            </p>
          </div>
        )}

        {!isInit && (
          <div className="flex items-start gap-2 rounded-xl bg-status-trip/10 border border-status-trip/30 px-3.5 py-3">
            <Icon name="info" size={16} className="text-status-trip shrink-0 mt-0.5" />
            <p className="text-sm text-text-slate">
              Existing booking snapshots keep their current fuel cost until you recompute.
            </p>
          </div>
        )}

        {unitChanged && (
          <Input
            label={`Type ${CONFIRM_PHRASE} to change the unit`}
            value={typed}
            autoComplete="off"
            spellCheck={false}
            placeholder={CONFIRM_PHRASE}
            disabled={saving}
            onChange={(e) => setTyped(e.target.value)}
          />
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            variant={unitChanged ? 'danger' : 'primary'}
            onClick={save}
            disabled={!canSave}
          >
            {saving && <Icon name="refresh" size={16} className="animate-spin" />}
            {isInit ? 'Create fuel setting' : 'Apply new price'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
