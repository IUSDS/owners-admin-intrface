/**
 * Edit one financial rule — two steps: change, then confirm.
 *
 * The confirm step is not ceremony. It shows the old → new diff *and* the
 * effect on a sample payout, because "20 → 25" means nothing until you see it
 * as "owner net $575.00 → $530.00". High-impact rules (revenue shares) and any
 * deactivation additionally require a typed confirmation.
 */
import { useMemo, useState } from 'react'
import Modal from '../../../components/ui/Modal.jsx'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import NumberField from '../../../components/ui/NumberField.jsx'
import { Dropdown } from '../../../components/ui/Dropdown.jsx'
import { Input } from '../../../components/ui/Input.jsx'
import { updateFinancialRule } from '../../../api/finance.js'
import {
  formatMoney,
  formatRuleValue,
  parseDecimal,
  validateNumber,
} from '../../../lib/money.js'
import { formatDateTime } from '../../../lib/format.js'
import { describeRule } from './ruleRegistry.js'
import { simulate } from './simulate.js'

const TYPE_OPTIONS = [
  { value: 'percentage', label: 'Percentage (%)' },
  { value: 'fixed', label: 'Fixed amount ($)' },
]

const SAMPLE_BASE = 1000
const CONFIRM_PHRASE = 'CONFIRM'

function Switch({ checked, onChange, disabled, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={[
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-border-blue/50',
        checked ? 'bg-status-available' : 'bg-divider-blue',
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
      ].join(' ')}
    >
      <span
        className={[
          'inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform',
          checked ? 'translate-x-5' : 'translate-x-0.5',
        ].join(' ')}
      />
    </button>
  )
}

function DiffRow({ label, from, to }) {
  const changed = from !== to
  return (
    <div className="flex items-center justify-between gap-4 py-2 border-b border-divider-blue/40 last:border-b-0">
      <span className="text-sm text-text-muted">{label}</span>
      <span className="flex items-center gap-2 text-sm tabular-nums">
        <span className={changed ? 'text-text-placeholder line-through' : 'text-text-slate'}>
          {from}
        </span>
        {changed && (
          <>
            <Icon name="chevronRight" size={13} className="text-text-muted" />
            <span className="font-bold text-navy">{to}</span>
          </>
        )}
      </span>
    </div>
  )
}

export default function RuleEditModal({ rule, rules, onClose, onSaved }) {
  const meta = describeRule(rule.key)

  const [step, setStep] = useState('edit') // 'edit' | 'confirm'
  const [value, setValue] = useState(String(rule.value ?? ''))
  const [type, setType] = useState(rule.type)
  const [isActive, setIsActive] = useState(rule.isActive)
  const [advanced, setAdvanced] = useState(false)
  const [typed, setTyped] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Re-arm the typed confirmation whenever the step changes, so stepping back
  // to edit and forward again can't reuse a stale confirmation.
  const [prevStep, setPrevStep] = useState(step)
  if (step !== prevStep) {
    setPrevStep(step)
    setTyped('')
  }

  const parsed = parseDecimal(value)
  const isPercent = type === 'percentage'

  const validation = validateNumber(value, {
    min: 0,
    max: isPercent ? 100 : undefined,
    label: 'Value',
  })

  const deactivating = rule.isActive && !isActive
  const highRisk = meta.risk === 'high' || deactivating
  const typeChanged = type !== rule.type

  const dirty = parsed !== rule.value || type !== rule.type || isActive !== rule.isActive

  /** Sample payout before and after, so the number has a consequence attached. */
  const impact = useMemo(() => {
    const before = simulate(rules, SAMPLE_BASE)
    const next = rules.map((r) =>
      r.key === rule.key ? { ...r, value: parsed ?? 0, type, isActive } : r
    )
    const after = simulate(next, SAMPLE_BASE)
    return { before: before.ownerNet, after: after.ownerNet }
  }, [rules, rule.key, parsed, type, isActive])

  const impactChanged = Math.abs(impact.after - impact.before) > 0.005

  async function save() {
    setSaving(true)
    setError('')
    try {
      await updateFinancialRule({ key: rule.key, value: parsed, type, isActive })
      onSaved({ key: rule.key, value: parsed, type, isActive })
    } catch (err) {
      setError(err?.message || 'Failed to update the rule.')
      setSaving(false)
    }
  }

  const canConfirm = !saving && (!highRisk || typed.trim() === CONFIRM_PHRASE)

  return (
    <Modal
      open
      onClose={saving ? () => {} : onClose}
      title={step === 'edit' ? `Edit ${meta.label}` : 'Confirm rule change'}
      size="lg"
    >
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 px-3 py-2 mb-4 rounded-xl bg-status-offline/10 text-status-offline text-sm"
        >
          <Icon name="warning" size={16} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {step === 'edit' ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-shell/60 border border-divider-blue/60 px-3.5 py-3">
            <code className="text-xs font-mono text-text-slate break-all">{rule.key}</code>
            {meta.description && (
              <p className="text-xs text-text-muted mt-1.5">{meta.description}</p>
            )}
            {rule.updatedAt && (
              <p className="text-[11px] text-text-muted mt-1.5">
                Last updated {formatDateTime(rule.updatedAt)}
              </p>
            )}
          </div>

          <NumberField
            label="Value"
            unit={isPercent ? 'percent' : 'currency'}
            value={value}
            onChange={setValue}
            min={0}
            max={isPercent ? 100 : undefined}
            invalid={Boolean(validation)}
            hint={validation || (isPercent ? 'Between 0 and 100.' : 'Amount in USD.')}
            disabled={saving}
          />

          {/* Rule type is locked by default: silently flipping a percentage into a
              fixed amount changes the maths without looking like a mistake. */}
          <div className="rounded-xl border border-divider-blue/60 px-3.5 py-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-navy">Rule type</div>
                <div className="text-xs text-text-muted">
                  Currently <span className="font-medium">{rule.type}</span>. Changing this
                  changes how the value is applied.
                </div>
              </div>
              {!advanced && (
                <Button size="sm" variant="ghost" onClick={() => setAdvanced(true)}>
                  Advanced
                </Button>
              )}
            </div>
            {advanced && (
              <div className="mt-3">
                <Dropdown value={type} onChange={setType} options={TYPE_OPTIONS} />
                {typeChanged && (
                  <p className="text-xs text-status-trip mt-1.5 flex items-start gap-1.5">
                    <Icon name="warning" size={13} className="shrink-0 mt-0.5" />
                    Switching {rule.type} → {type} changes the calculation, not just the
                    display.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl bg-shell/60 border border-divider-blue/60 px-3.5 py-3">
            <div>
              <div className="text-sm font-medium text-navy">Active</div>
              <div className="text-xs text-text-muted">
                Inactive rules are excluded from all future calculations.
              </div>
            </div>
            <Switch
              checked={isActive}
              onChange={setIsActive}
              disabled={saving}
              label="Rule active"
            />
          </div>

          {deactivating && (
            <div className="flex items-start gap-2 rounded-xl bg-status-offline/5 border border-status-offline/30 px-3.5 py-3">
              <Icon name="warning" size={16} className="text-status-offline shrink-0 mt-0.5" />
              <p className="text-sm text-text-slate">
                Deactivating excludes <span className="font-semibold">{meta.label}</span> from
                finance calculations — the engine stops using this saved value and falls back
                to its built-in default. Per-booking overrides still take priority over both.
              </p>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => setStep('confirm')}
              disabled={!dirty || Boolean(validation)}
            >
              Review change <Icon name="chevronRight" size={16} />
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-divider-blue/60 px-3.5 py-2">
            <DiffRow
              label="Value"
              from={formatRuleValue(rule.value, rule.type)}
              to={formatRuleValue(parsed, type)}
            />
            {typeChanged && <DiffRow label="Type" from={rule.type} to={type} />}
            {isActive !== rule.isActive && (
              <DiffRow
                label="Status"
                from={rule.isActive ? 'Active' : 'Inactive'}
                to={isActive ? 'Active' : 'Inactive'}
              />
            )}
          </div>

          {impactChanged ? (
            <div className="rounded-xl bg-card-tint px-3.5 py-3">
              <div className="text-[11px] uppercase tracking-wide text-text-muted">
                Impact on a {formatMoney(SAMPLE_BASE)} base rate
              </div>
              <div className="flex items-center gap-2 mt-1 text-lg tabular-nums">
                <span className="text-text-placeholder line-through">
                  {formatMoney(impact.before)}
                </span>
                <Icon name="chevronRight" size={16} className="text-text-muted" />
                <span className="font-bold text-navy">{formatMoney(impact.after)}</span>
                <Badge variant={impact.after < impact.before ? 'danger' : 'success'}>
                  {impact.after < impact.before ? 'owner receives less' : 'owner receives more'}
                </Badge>
              </div>
              <div className="text-[11px] text-text-muted mt-1.5">
                Illustration — excludes fuel, expenses and per-booking overrides.
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-shell/60 border border-divider-blue/60 px-3.5 py-3 text-sm text-text-muted">
              No change to the sample payout — this rule isn&rsquo;t part of the illustrated
              calculation.
            </div>
          )}

          <div className="flex items-start gap-2 rounded-xl bg-status-trip/10 border border-status-trip/30 px-3.5 py-3">
            <Icon name="info" size={16} className="text-status-trip shrink-0 mt-0.5" />
            <p className="text-sm text-text-slate">
              This applies to <span className="font-semibold">future calculations</span>.
              Existing booking snapshots keep their current figures until you recompute.
            </p>
          </div>

          {highRisk && (
            <Input
              label={`Type ${CONFIRM_PHRASE} to continue`}
              value={typed}
              autoComplete="off"
              spellCheck={false}
              placeholder={CONFIRM_PHRASE}
              disabled={saving}
              onChange={(e) => setTyped(e.target.value)}
            />
          )}

          <div className="flex justify-between gap-2 pt-1">
            <Button variant="ghost" onClick={() => setStep('edit')} disabled={saving}>
              <Icon name="chevronLeft" size={16} /> Back
            </Button>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={onClose} disabled={saving}>
                Cancel
              </Button>
              <Button
                variant={highRisk ? 'danger' : 'primary'}
                onClick={save}
                disabled={!canConfirm}
              >
                {saving && <Icon name="refresh" size={16} className="animate-spin" />}
                Save rule
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}
