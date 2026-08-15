/**
 * One tour-pricing row, editable in place.
 *
 * Inline rather than modal: this is a numeric matrix and an admin repricing a
 * fleet would otherwise open and dismiss a dialog per row.
 *
 * KC price is derived (kyc_points × dollar_per_point) so it previews live while
 * typing, and the saved row is taken from the PATCH response — the server is
 * authoritative for the derived figure.
 *
 * Flow: view → edit → confirm → saved. The confirm step is an inline strip, not
 * a dialog, so the friction stays proportional to a single-number change.
 */
import { useState } from 'react'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import NumberField from '../../../components/ui/NumberField.jsx'
import { formatMoney, formatPoints, parseDecimal } from '../../../lib/money.js'
import { updateTourPricing } from '../../../api/finance.js'

/** Mirrors the server's derivation so the preview matches what will be saved. */
function derivedKc(points, perPoint) {
  const p = parseDecimal(points)
  const d = parseDecimal(perPoint)
  if (p == null || d == null) return null
  return p * d
}

export default function TourPricingRow({ row, onSaved, onError }) {
  const [mode, setMode] = useState('view') // 'view' | 'edit' | 'confirm'
  const [points, setPoints] = useState(String(row.kycPoints ?? ''))
  const [perPoint, setPerPoint] = useState(String(row.dollarPerPoint ?? ''))
  const [saving, setSaving] = useState(false)

  const nextPoints = parseDecimal(points)
  const nextPerPoint = parseDecimal(perPoint)
  const preview = derivedKc(points, perPoint)

  const valid = nextPoints != null && nextPoints >= 0 && nextPerPoint != null && nextPerPoint > 0
  const dirty = nextPoints !== row.kycPoints || nextPerPoint !== row.dollarPerPoint

  function reset() {
    setPoints(String(row.kycPoints ?? ''))
    setPerPoint(String(row.dollarPerPoint ?? ''))
    setMode('view')
  }

  function onKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (valid && dirty) setMode('confirm')
    } else if (e.key === 'Escape') {
      e.preventDefault()
      reset()
    }
  }

  async function save() {
    setSaving(true)
    try {
      const updated = await updateTourPricing(row.id, {
        kycPoints: nextPoints,
        dollarPerPoint: nextPerPoint,
      })
      onSaved(updated)
      setMode('view')
    } catch (err) {
      onError(err?.message || 'Failed to update tour pricing.')
      setMode('edit')
    } finally {
      setSaving(false)
    }
  }

  if (mode === 'view') {
    return (
      <tr className="border-b border-divider-blue/40 hover:bg-chip/40 transition-colors">
        <td className="px-4 py-3 text-text-slate font-medium">{row.tourTypeName}</td>
        <td className="px-4 py-3">
          <Badge variant="info">{formatPoints(row.kycPoints)} pts</Badge>
        </td>
        <td className="px-4 py-3 text-text-slate tabular-nums">
          {formatMoney(row.dollarPerPoint)}
        </td>
        <td className="px-4 py-3">
          <span className="inline-flex items-center gap-2">
            <span className="font-semibold text-navy tabular-nums">
              {formatMoney(row.kcPrice)}
            </span>
            <Badge variant="muted">auto</Badge>
          </span>
        </td>
        <td className="px-4 py-3 text-right">
          <Button size="sm" variant="ghost" onClick={() => setMode('edit')}>
            <Icon name="edit" size={14} /> Edit
          </Button>
        </td>
      </tr>
    )
  }

  if (mode === 'confirm') {
    return (
      <tr className="border-b border-divider-blue/40 bg-card-tint/60">
        <td className="px-4 py-3 text-text-slate font-medium align-top">{row.tourTypeName}</td>
        <td colSpan={4} className="px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm">
              <span className="inline-flex items-center gap-1.5">
                <span className="text-text-muted text-xs uppercase tracking-wide">Points</span>
                <span className="text-text-placeholder line-through tabular-nums">
                  {formatPoints(row.kycPoints)}
                </span>
                <Icon name="chevronRight" size={13} className="text-text-muted" />
                <span className="font-bold text-navy tabular-nums">
                  {formatPoints(nextPoints)}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="text-text-muted text-xs uppercase tracking-wide">KC price</span>
                <span className="text-text-placeholder line-through tabular-nums">
                  {formatMoney(row.kcPrice)}
                </span>
                <Icon name="chevronRight" size={13} className="text-text-muted" />
                <span className="font-bold text-navy tabular-nums">{formatMoney(preview)}</span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => setMode('edit')} disabled={saving}>
                Back
              </Button>
              <Button size="sm" variant="primary" onClick={save} disabled={saving}>
                {saving && <Icon name="refresh" size={13} className="animate-spin" />}
                Confirm
              </Button>
            </div>
          </div>
        </td>
      </tr>
    )
  }

  return (
    <tr className="border-b border-divider-blue/40 bg-shell/50" onKeyDown={onKeyDown}>
      <td className="px-4 py-3 text-text-slate font-medium align-middle">{row.tourTypeName}</td>
      <td className="px-4 py-3">
        <NumberField
          aria-label={`KYC points for ${row.tourTypeName}`}
          unit="pts"
          min={0}
          value={points}
          onChange={setPoints}
          className="w-32"
          autoFocus
        />
      </td>
      <td className="px-4 py-3">
        <NumberField
          aria-label={`Dollars per point for ${row.tourTypeName}`}
          unit="currency"
          min={0}
          step="0.01"
          value={perPoint}
          onChange={setPerPoint}
          className="w-32"
        />
      </td>
      <td className="px-4 py-3">
        <span className="inline-flex flex-col">
          <span className="font-semibold text-navy tabular-nums" aria-live="polite">
            {preview == null ? '—' : formatMoney(preview)}
          </span>
          <span className="text-[10px] text-text-muted">points × $/point</span>
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center justify-end gap-2">
          <Button size="sm" variant="ghost" onClick={reset}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => setMode('confirm')}
            disabled={!valid || !dirty}
          >
            Review
          </Button>
        </div>
      </td>
    </tr>
  )
}
