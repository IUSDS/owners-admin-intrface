/**
 * Add or edit a per-booking finance override.
 *
 * The picker is a CLOSED list of the five keys the backend accepts (plan Q1) —
 * it validates server-side and 400s on anything else, so a free-text field
 * would only ever produce errors. `fuel.price_per_gallon` compares against fuel
 * settings rather than the financial rules, since fuel isn't a rule.
 *
 * POST is an upsert (plan Q2), so editing and adding are the same request.
 */
import { useMemo, useState } from 'react'
import Modal from '../../../components/ui/Modal.jsx'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import { Dropdown } from '../../../components/ui/Dropdown.jsx'
import NumberField from '../../../components/ui/NumberField.jsx'
import { setBookingOverride } from '../../../api/finance.js'
import { formatRuleValue, parseDecimal, validateNumber } from '../../../lib/money.js'
import { OVERRIDE_KEYS, OVERRIDE_META, globalValueFor } from './overrideKeys.js'

export default function OverrideEditModal({
  bookingId,
  override, // null when adding
  globalRules = [],
  fuelSettings = null,
  existingKeys = [],
  onClose,
  onSaved,
}) {
  const isEdit = Boolean(override)

  const [key, setKey] = useState(override?.key || '')
  const [value, setValue] = useState(override ? String(override.value ?? '') : '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Only offer keys that aren't already overridden on this booking.
  const options = useMemo(() => {
    const taken = new Set(existingKeys.filter((k) => k !== override?.key))
    return OVERRIDE_KEYS.filter((k) => !taken.has(k)).map((k) => {
      const g = globalValueFor(k, { rules: globalRules, fuelSettings })
      return {
        value: k,
        label: OVERRIDE_META[k].label,
        hint: g ? `${k} · currently ${formatRuleValue(g.value, g.type)}` : k,
      }
    })
  }, [globalRules, fuelSettings, existingKeys, override])

  const meta = OVERRIDE_META[key] || null
  const isPercent = meta?.unit === 'percent'
  const global = key ? globalValueFor(key, { rules: globalRules, fuelSettings }) : null

  const validation = validateNumber(value, {
    min: 0,
    max: isPercent ? 100 : undefined,
    label: 'Override value',
  })

  const parsed = parseDecimal(value)
  const canSave = !saving && Boolean(key) && !validation && parsed != null

  async function save() {
    setSaving(true)
    setError('')
    try {
      await setBookingOverride(bookingId, key, parsed)
      onSaved({ key, value: parsed })
    } catch (err) {
      setError(err?.message || 'Failed to save the override.')
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={saving ? () => {} : onClose}
      title={
        isEdit
          ? `Edit override · ${OVERRIDE_META[override.key]?.label || override.key}`
          : 'Add finance override'
      }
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

        {isEdit ? (
          <div className="rounded-xl bg-shell/60 border border-divider-blue/60 px-3.5 py-3">
            <code className="text-xs font-mono text-text-slate break-all">{override.key}</code>
          </div>
        ) : (
          <div>
            <Dropdown
              label="Rule to override *"
              value={key}
              onChange={setKey}
              options={options}
              placeholder={
                options.length ? 'Select a rule…' : 'All overridable rules are already set'
              }
            />
            <p className="text-[11px] text-text-muted mt-1.5">
              These are the only five values the finance engine accepts as per-booking
              overrides.
            </p>
          </div>
        )}

        {global && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-shell/60 border border-divider-blue/60 px-3.5 py-2.5">
            <span className="text-sm text-text-muted">
              Current value <span className="text-[11px]">({global.source})</span>
            </span>
            <span className="flex items-center gap-2">
              <Badge variant="default">{formatRuleValue(global.value, global.type)}</Badge>
              {global.isActive === false && <Badge variant="muted">rule inactive</Badge>}
            </span>
          </div>
        )}

        <NumberField
          label="Override value *"
          unit={isPercent ? 'percent' : 'currency'}
          min={0}
          max={isPercent ? 100 : undefined}
          value={value}
          onChange={setValue}
          invalid={Boolean(validation)}
          hint={
            validation ||
            (global
              ? `Applies to this booking only — the ${global.source} stays at ${formatRuleValue(
                  global.value,
                  global.type
                )}.`
              : 'Applies to this booking only.')
          }
          disabled={saving}
        />

        {key === 'fuel.price_per_gallon' && (
          <div className="flex items-start gap-2 rounded-xl bg-shell/60 border border-divider-blue/60 px-3.5 py-3">
            <Icon name="info" size={16} className="text-navy shrink-0 mt-0.5" />
            <p className="text-sm text-text-slate">
              This overrides the fuel <span className="font-semibold">price per gallon</span>{' '}
              for this booking, not the fuel cost itself. The cost is still that price ×
              the booking&rsquo;s gallons.
            </p>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-xl bg-status-trip/10 border border-status-trip/30 px-3.5 py-3">
          <Icon name="info" size={16} className="text-status-trip shrink-0 mt-0.5" />
          <p className="text-sm text-text-slate">
            Overrides take effect when this booking is recomputed. The saved snapshot
            won&rsquo;t change until then. Recomputing preserves overrides — it never
            clears them.
          </p>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save} disabled={!canSave}>
            {saving && <Icon name="refresh" size={16} className="animate-spin" />}
            {isEdit ? 'Save override' : 'Add override'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
