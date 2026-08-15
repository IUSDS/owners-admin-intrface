/**
 * Per-booking finance overrides: manual corrections that apply to one booking
 * without touching the global rules.
 *
 * Removing an override changes a payout, so it is treated as destructive.
 */
import { useState } from 'react'
import { Card, CardHeader } from '../../../components/ui/Card.jsx'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import ConfirmDialog from '../../../components/ui/ConfirmDialog.jsx'
import { useToast } from '../../../components/ui/Toast.jsx'
import OverrideEditModal from './OverrideEditModal.jsx'
import { deleteBookingOverride } from '../../../api/finance.js'
import { formatRuleValue } from '../../../lib/money.js'
import { formatDateTime } from '../../../lib/format.js'
import { OVERRIDE_META, globalValueFor } from './overrideKeys.js'

export default function BookingOverridesPanel({
  bookingId,
  overrides = [],
  globalRules = [],
  fuelSettings = null,
  loading = false,
  error = '',
  onChanged,
}) {
  const toast = useToast()
  const [editing, setEditing] = useState(null) // null | { override } | { override: null }
  const [removing, setRemoving] = useState(null)
  const [busy, setBusy] = useState(false)
  const [removeError, setRemoveError] = useState('')

  async function confirmRemove() {
    setBusy(true)
    setRemoveError('')
    try {
      await deleteBookingOverride(bookingId, removing.key)
      toast.success(
        'Override removed',
        `${removing.key} falls back to the global rule on the next recompute.`
      )
      setRemoving(null)
      onChanged()
    } catch (err) {
      setRemoveError(err?.message || 'Failed to remove the override.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader
        title="Finance overrides"
        subtitle="Manual corrections that apply to this booking only."
        action={
          <Button size="sm" variant="primary" onClick={() => setEditing({ override: null })}>
            <Icon name="plus" size={14} /> Add
          </Button>
        }
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 px-3 py-2 mb-3 rounded-xl bg-status-offline/10 text-status-offline text-sm"
        >
          <Icon name="warning" size={16} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-text-muted text-sm">
          <Icon name="refresh" size={15} className="animate-spin" /> Loading overrides…
        </div>
      ) : overrides.length === 0 ? (
        <p className="text-sm text-text-muted py-2">
          No overrides. This booking uses the global financial rules.
        </p>
      ) : (
        <ul className="space-y-2">
          {overrides.map((o) => {
            const meta = OVERRIDE_META[o.key] || { label: o.key }
            const global = globalValueFor(o.key, { rules: globalRules, fuelSettings })
            return (
              <li
                key={o.key}
                className="rounded-xl border border-border-blue/40 bg-chip/30 px-3.5 py-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-navy truncate">{meta.label}</div>
                    <code className="block text-[11px] font-mono text-text-muted truncate">
                      {o.key}
                    </code>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button size="sm" variant="ghost" onClick={() => setEditing({ override: o })}>
                      <Icon name="edit" size={13} />
                      <span className="sr-only">Edit {meta.label} override</span>
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setRemoving(o)}>
                      <Icon name="trash" size={13} className="text-status-offline" />
                      <span className="sr-only">Remove {meta.label} override</span>
                    </Button>
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-2 text-sm tabular-nums">
                  {global && (
                    <>
                      <span className="text-text-placeholder line-through">
                        {formatRuleValue(global.value, global.type)}
                      </span>
                      <Icon name="chevronRight" size={13} className="text-text-muted" />
                    </>
                  )}
                  <span className="font-bold text-navy">
                    {formatRuleValue(o.value, global?.type)}
                  </span>
                  <Badge variant="warn">override</Badge>
                </div>

                {(o.createdBy || o.updatedAt) && (
                  <div className="text-[11px] text-text-muted mt-1.5">
                    {o.createdBy && (
                      <>
                        By <span className="text-text-slate font-medium">{o.createdBy}</span>
                      </>
                    )}
                    {o.updatedAt && ` · ${formatDateTime(o.updatedAt)}`}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {editing && (
        <OverrideEditModal
          bookingId={bookingId}
          override={editing.override}
          globalRules={globalRules}
          fuelSettings={fuelSettings}
          existingKeys={overrides.map((o) => o.key)}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setEditing(null)
            toast.success(
              editing.override ? 'Override updated' : 'Override added',
              `${saved.key} — recompute this booking to apply it.`
            )
            onChanged()
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => {
          setRemoving(null)
          setRemoveError('')
        }}
        onConfirm={confirmRemove}
        title="Remove this override?"
        variant="danger"
        confirmLabel="Remove override"
        busy={busy}
        error={removeError}
        message={
          removing
            ? `${OVERRIDE_META[removing.key]?.label || removing.key} will fall back to the global value the next time this booking is recomputed, which will change the payout.`
            : ''
        }
      />
    </Card>
  )
}
