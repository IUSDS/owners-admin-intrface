/**
 * Create financial rules.
 *
 * POST /rules takes an ARRAY and answers with { created[], errors[] }, so this
 * is built around multi-add: pick several catalogued rules that don't exist yet
 * and create them in one call.
 *
 * The response is rendered per key. Collapsing a `partial_success` into a
 * single "saved!" toast would tell the admin four rules were created when three
 * of them 409'd.
 */
import { useMemo, useState } from 'react'
import Modal from '../../../components/ui/Modal.jsx'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import { Input } from '../../../components/ui/Input.jsx'
import { Dropdown } from '../../../components/ui/Dropdown.jsx'
import NumberField from '../../../components/ui/NumberField.jsx'
import { createFinancialRules } from '../../../api/finance.js'
import { formatRuleValue, parseDecimal, validateNumber } from '../../../lib/money.js'
import { catalogGaps } from './ruleRegistry.js'

const TYPE_OPTIONS = [
  { value: 'percentage', label: 'Percentage (%)' },
  { value: 'fixed', label: 'Fixed amount ($)' },
]

const KEY_RE = /^[a-z0-9]+(?:_[a-z0-9]+)*(?:\.[a-z0-9]+(?:_[a-z0-9]+)*)+$/

export default function RuleCreateModal({ existingRules, onClose, onCreated, onEditExisting }) {
  const gaps = useMemo(() => catalogGaps(existingRules), [existingRules])

  const [mode, setMode] = useState(gaps.length ? 'catalog' : 'custom')
  const [selected, setSelected] = useState({}) // key -> value string
  const [custom, setCustom] = useState({ key: '', value: '', type: 'percentage' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [outcome, setOutcome] = useState(null)

  const existingKeys = useMemo(() => new Set(existingRules.map((r) => r.key)), [existingRules])

  function toggle(gap) {
    setSelected((s) => {
      if (gap.key in s) {
        const next = { ...s }
        delete next[gap.key]
        return next
      }
      return { ...s, [gap.key]: gap.defaultValue ?? '' }
    })
  }

  const selectedKeys = Object.keys(selected)

  const customKeyError = custom.key
    ? existingKeys.has(custom.key.trim())
      ? 'A rule with this key already exists — edit it instead.'
      : KEY_RE.test(custom.key.trim())
        ? ''
        : 'Use dotted lower_snake_case, e.g. discount.default_percentage'
    : ''

  const customValueError = custom.value
    ? validateNumber(custom.value, {
        min: 0,
        max: custom.type === 'percentage' ? 100 : undefined,
        label: 'Value',
      })
    : ''

  const canSubmit =
    mode === 'catalog'
      ? selectedKeys.length > 0 && selectedKeys.every((k) => parseDecimal(selected[k]) != null)
      : Boolean(custom.key.trim()) &&
        !customKeyError &&
        parseDecimal(custom.value) != null &&
        !customValueError

  async function submit() {
    setSaving(true)
    setError('')
    try {
      const payload =
        mode === 'catalog'
          ? selectedKeys.map((key) => ({
              key,
              value: parseDecimal(selected[key]),
              type: gaps.find((g) => g.key === key)?.type || 'fixed',
              isActive: true,
            }))
          : [
              {
                key: custom.key.trim(),
                value: parseDecimal(custom.value),
                type: custom.type,
                isActive: true,
              },
            ]

      const res = await createFinancialRules(payload)
      setOutcome(res)
      if (res.created.length > 0) onCreated(res)
    } catch (err) {
      setError(err?.message || 'Failed to create rules.')
    } finally {
      setSaving(false)
    }
  }

  // ---- Result view: per-key outcomes -------------------------------------
  if (outcome) {
    const { created, errors } = outcome
    return (
      <Modal open onClose={onClose} title="Rule creation results" size="lg">
        <div className="space-y-3">
          {created.map((c) => (
            <div
              key={c.key}
              className="flex items-center justify-between gap-3 rounded-xl border border-status-available/30 bg-status-available/5 px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-navy truncate">{c.key}</div>
                <div className="text-xs text-text-muted">
                  Created at {formatRuleValue(c.value, c.type)}
                </div>
              </div>
              <Badge variant="success">
                <Icon name="check" size={11} /> Created
              </Badge>
            </div>
          ))}

          {errors.map((e) => (
            <div
              key={e.key}
              className="rounded-xl border border-status-offline/30 bg-status-offline/5 px-3.5 py-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-navy truncate">{e.key}</div>
                  <div className="text-xs text-text-slate mt-0.5">{e.detail}</div>
                </div>
                <Badge variant="danger">{e.statusCode || 'Failed'}</Badge>
              </div>
              {e.statusCode === 409 && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-2"
                  onClick={() => onEditExisting(e.key)}
                >
                  <Icon name="edit" size={13} /> Edit the existing rule instead
                </Button>
              )}
            </div>
          ))}

          {created.length === 0 && errors.length === 0 && (
            <p className="text-sm text-text-muted">The server returned no results.</p>
          )}

          <div className="flex justify-end pt-1">
            <Button variant="primary" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      </Modal>
    )
  }

  // ---- Form view ---------------------------------------------------------
  return (
    <Modal open onClose={onClose} title="Add financial rules" size="lg">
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

        <div className="inline-flex rounded-xl bg-shell p-1 gap-1">
          {[
            { value: 'catalog', label: `From catalog${gaps.length ? ` (${gaps.length})` : ''}` },
            { value: 'custom', label: 'Custom rule' },
          ].map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setMode(m.value)}
              className={[
                'h-8 px-3 rounded-lg text-xs font-medium transition-colors',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-border-blue/50',
                mode === m.value ? 'bg-white text-navy shadow-card' : 'text-text-muted hover:text-navy',
              ].join(' ')}
            >
              {m.label}
            </button>
          ))}
        </div>

        {mode === 'catalog' ? (
          gaps.length === 0 ? (
            <div className="rounded-xl bg-shell/60 border border-divider-blue/60 px-3.5 py-4 text-sm text-text-muted">
              Every catalogued rule already exists. Use{' '}
              <span className="font-medium text-navy">Custom rule</span> to add one outside
              the catalog.
            </div>
          ) : (
            <>
              <p className="text-sm text-text-muted">
                Rules the admin UI knows about that aren&rsquo;t configured yet. Select any
                number — they&rsquo;re created in a single request.
              </p>
              <div className="space-y-2">
                {gaps.map((g) => {
                  const on = g.key in selected
                  return (
                    <div
                      key={g.key}
                      className={[
                        'rounded-xl border px-3.5 py-3 transition-colors',
                        on ? 'border-border-blue bg-chip/40' : 'border-divider-blue/60',
                      ].join(' ')}
                    >
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => toggle(g)}
                          className="mt-1 h-4 w-4 accent-navy"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-navy">{g.label}</span>
                          <code className="block text-[11px] font-mono text-text-muted truncate">
                            {g.key}
                          </code>
                          {g.description && (
                            <span className="block text-xs text-text-slate mt-1">
                              {g.description}
                            </span>
                          )}
                        </span>
                        <Badge variant={g.type === 'percentage' ? 'info' : 'default'}>
                          {g.type === 'percentage' ? '%' : '$'}
                        </Badge>
                      </label>

                      {on && (
                        <div className="mt-3 pl-7">
                          <NumberField
                            label="Value"
                            unit={g.type === 'percentage' ? 'percent' : 'currency'}
                            min={0}
                            max={g.type === 'percentage' ? 100 : undefined}
                            value={selected[g.key]}
                            onChange={(v) => setSelected((s) => ({ ...s, [g.key]: v }))}
                          />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </>
          )
        ) : (
          <div className="space-y-4">
            <Input
              label="Rule key *"
              placeholder="e.g. cleaning.default_amount"
              value={custom.key}
              spellCheck={false}
              onChange={(e) => setCustom((c) => ({ ...c, key: e.target.value }))}
            />
            {customKeyError && (
              <p className="text-xs text-status-offline -mt-2 flex items-start gap-1.5">
                <Icon name="warning" size={13} className="shrink-0 mt-0.5" />
                {customKeyError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Dropdown
                label="Rule type"
                value={custom.type}
                onChange={(v) => setCustom((c) => ({ ...c, type: v }))}
                options={TYPE_OPTIONS}
              />
              <NumberField
                label="Value *"
                unit={custom.type === 'percentage' ? 'percent' : 'currency'}
                min={0}
                max={custom.type === 'percentage' ? 100 : undefined}
                value={custom.value}
                onChange={(v) => setCustom((c) => ({ ...c, value: v }))}
                invalid={Boolean(customValueError)}
                hint={customValueError}
              />
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-shell/60 border border-divider-blue/60 px-3.5 py-3">
              <Icon name="info" size={16} className="text-navy shrink-0 mt-0.5" />
              <p className="text-sm text-text-slate">
                A custom rule only affects payouts if the finance engine reads that exact
                key. Confirm the key with the backend team before relying on it.
              </p>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit} disabled={!canSubmit || saving}>
            {saving && <Icon name="refresh" size={16} className="animate-spin" />}
            {mode === 'catalog' && selectedKeys.length > 1
              ? `Create ${selectedKeys.length} rules`
              : 'Create rule'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
