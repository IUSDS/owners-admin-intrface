import { useCallback, useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import Badge, { STATUS_VARIANT } from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { Textarea } from '../../components/ui/Input.jsx'
import { formatCurrency, formatDate, formatDateTime } from '../../lib/format.js'
import { formatRuleValue } from '../../lib/money.js'
import { getBooking, reviewBooking } from '../../api/bookings.js'
import { listBookingOverrides } from '../../api/finance.js'
import { listLedgerEntries, voidLedgerEntry } from '../../api/ledger.js'
import { useOptionalFinanceConfig } from '../../context/FinanceConfigContext.jsx'
import { useToast } from '../../components/ui/Toast.jsx'
import BookingOverridesPanel from './finance/BookingOverridesPanel.jsx'
import { overridesByLine, globalValueFor } from './finance/overrideKeys.js'
import RecomputeDialog from '../finance/recompute/RecomputeDialog.jsx'
import LedgerEntryTable from '../ledger/entries/LedgerEntryTable.jsx'
import LedgerEntryModal from '../ledger/entries/LedgerEntryModal.jsx'
import VoidEntryDialog from '../ledger/entries/VoidEntryDialog.jsx'
import { knownCategories } from '../ledger/entries/categories.js'

// ---------------------------------------------------------------------------
// Small display helpers
// ---------------------------------------------------------------------------

function bookingVariant(status) {
  return STATUS_VARIANT[(status || '').toUpperCase().replace(/\s+/g, '_')] || 'default'
}

/** Money from a Number (finance / computed values). Missing → $0.00, never a dash. */
const money = (v) => formatCurrency(v ?? 0, { precise: true })

/** Money from a source display string like "0.00" (kept precise, $0.00 when blank). */
function moneyStr(v) {
  if (v == null || v === '') return formatCurrency(0, { precise: true })
  const n = Number(v)
  return isNaN(n) ? v : formatCurrency(n, { precise: true })
}

/** Count value → number, or muted em-dash when zero/absent. */
function countText(v) {
  return v ? v : '0'
}

/** A labelled value in a responsive definition grid. */
function Field({ label, value, mono = false }) {
  const isEmpty = value == null || value === '' || value === '—'
  return (
    <div className="py-2.5 border-b border-divider-blue/40 last:border-b-0">
      <dt className="text-[11px] uppercase tracking-wide text-text-muted">{label}</dt>
      <dd
        className={[
          'mt-0.5 text-sm',
          isEmpty ? 'text-text-placeholder' : 'text-text-slate font-medium',
          mono ? 'font-mono break-all' : '',
        ].join(' ')}
      >
        {isEmpty ? '—' : value}
      </dd>
    </div>
  )
}

/** yes / no style flag as a compact badge. */
function BoolChip({ value }) {
  const on = ['yes', 'true', '1', 'y'].includes(String(value).trim().toLowerCase())
  const off = ['no', 'false', '0', 'n', ''].includes(String(value ?? '').trim().toLowerCase())
  if (!on && !off) return <span className="text-text-slate font-medium">{value}</span>
  return <Badge variant={on ? 'success' : 'muted'}>{on ? 'Yes' : 'No'}</Badge>
}

/** "Global 5% → override 8%" — the whole point of the provenance chip. */
function overrideTitle(override, globalRule) {
  if (!globalRule) return `Overridden to ${override.rawValue} for this booking`
  return `Global ${formatRuleValue(globalRule.value, globalRule.type)} → override ${formatRuleValue(
    override.value,
    globalRule.type
  )}`
}

/**
 * A finance breakdown line.
 *
 * When the line's rule was overridden for this booking, it carries an
 * "overridden" chip naming the global value it replaced — otherwise a figure
 * that disagrees with the configured rules looks like a bug rather than a
 * deliberate correction.
 */
function Line({ label, value, negative, strong, highlight, muted, override, globalRule, hint }) {
  return (
    <div
      className={[
        'flex items-center justify-between gap-4 py-2.5 text-sm',
        highlight
          ? 'mt-1 pt-3 border-t-2 border-navy/50'
          : strong
            ? 'border-b border-divider-blue'
            : 'border-b border-divider-blue/40',
      ].join(' ')}
    >
      <span
        className={[
          'flex items-center gap-1.5 min-w-0',
          strong ? 'text-navy font-semibold' : muted ? 'text-text-placeholder' : 'text-text-muted',
        ].join(' ')}
      >
        <span className="truncate">{label}</span>
        {hint && (
          <span className="text-[11px] font-normal text-text-muted shrink-0">({hint})</span>
        )}
        {override && (
          // Badge doesn't forward arbitrary DOM props, so the tooltip lives on a
          // wrapper; the sr-only copy carries the same detail for screen readers,
          // since a title attribute alone is not reliably announced.
          <span className="shrink-0" title={overrideTitle(override, globalRule)}>
            <Badge variant="warn">
              <Icon name="edit" size={10} /> overridden
            </Badge>
            <span className="sr-only"> — {overrideTitle(override, globalRule)}</span>
          </span>
        )}
      </span>
      <span
        className={[
          'tabular-nums shrink-0',
          strong ? 'text-navy font-bold text-base' : 'text-text-slate font-medium',
          negative ? '!text-status-offline' : '',
        ].join(' ')}
      >
        {value}
      </span>
    </div>
  )
}

/** Top summary stat tile. */
function Stat({ label, children }) {
  return (
    <Card className="!p-4">
      <div className="text-[11px] uppercase tracking-wide text-text-muted mb-1.5">{label}</div>
      {children}
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Tab content
// ---------------------------------------------------------------------------

function OverviewTab({ b }) {
  const isPoints = b.pricingStrategy === 'points_based' || b.points.cost != null

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <Card>
        <CardHeader title="Schedule & tour" />
        <dl>
          <Field label="Tour type" value={b.tourType} />
          <Field label="Starts" value={formatDateTime(b.startAt)} />
          <Field label="Ends" value={formatDateTime(b.endAt)} />
          <Field label="Pickup point" value={b.pickupPoint} />
          <Field label="Captain" value={b.captainAssigned} />
          <Field label="Booked on" value={formatDateTime(b.createdAt)} />
        </dl>
      </Card>

      <Card>
        <CardHeader title="Guests & add-ons" />
        <div className="grid grid-cols-2 gap-x-6">
          <dl>
            <Field label="Adults" value={countText(b.adults)} />
            <Field label="Kids" value={countText(b.kids)} />
            <Field label="Adult beverages" value={<BoolChip value={b.adultBeverages} />} />
            <Field label="Catering" value={<BoolChip value={b.cateringOption} />} />
            <Field label="Tubing" value={<BoolChip value={b.tubing} />} />
          </dl>
          <dl>
            <Field label="E-Foil" value={countText(b.eFoilCount)} />
            <Field label="Sea Bob" value={countText(b.seaBobCount)} />
            <Field label="Jet Ski" value={countText(b.jetSkiCount)} />
            <Field label="Staff gratuity" value={money(b.staffGratuity)} />
            <Field label="Fuel (gal)" value={b.fuelGallons ?? '—'} />
          </dl>
        </div>
        {(b.otherAddOns || b.otherCost || b.otherCostDesc) && (
          <div className="mt-2 pt-2 border-t border-divider-blue/40">
            <dl>
              <Field label="Other add-ons" value={b.otherAddOns} />
              <Field label="Other cost" value={money(b.otherCost)} />
              <Field label="Other cost note" value={b.otherCostDesc} />
            </dl>
          </div>
        )}
      </Card>

      <Card>
        <CardHeader title="Payments" subtitle="As reported by the booking source." />
        <dl>
          <Field label="Invoice price" value={moneyStr(b.payments.invoicePrice)} />
          <Field label="Amount paid" value={moneyStr(b.payments.amountPaid)} />
          <Field label="Receipt subtotal" value={moneyStr(b.payments.subtotal)} />
          <Field label="Receipt taxes" value={moneyStr(b.payments.taxes)} />
          <Field label="Receipt total" value={moneyStr(b.payments.total)} />
          <Field label="Amount due" value={money(b.payments.amountDue)} />
          <Field label="Booking fee" value={money(b.payments.bookingFee)} />
        </dl>
      </Card>

      {isPoints && (
        <Card>
          <CardHeader title="Points" subtitle="Points-based (membership) booking." />
          <dl>
            <Field label="Points cost" value={b.points.cost ?? '—'} />
            <Field label="Balance after booking" value={b.points.balanceAfter ?? '—'} />
            <Field
              label="Discount"
              value={b.points.discountPercentage != null ? `${b.points.discountPercentage}%` : '—'}
            />
            <Field label="Discount name" value={b.points.discountName} />
          </dl>
        </Card>
      )}
    </div>
  )
}

function FinanceTab({ finance, overrides, globalRules, fuelSettings, onRecompute }) {
  if (!finance) {
    return (
      <EmptyState
        icon="chart"
        title="No finance snapshot"
        hint="This booking has no computed finance snapshot yet."
        action={
          <Button variant="primary" onClick={onRecompute}>
            <Icon name="refresh" size={16} /> Compute finance
          </Button>
        }
      />
    )
  }

  const byLine = overridesByLine(overrides)
  /** Props for a line that may carry an override chip. */
  const ov = (lineId) => {
    const o = byLine[lineId]
    if (!o) return {}
    // fuel.price_per_gallon resolves against fuel settings, not the rules list.
    return { override: o, globalRule: globalValueFor(o.key, { rules: globalRules, fuelSettings }) }
  }

  return (
    <Card>
      <CardHeader
        title="Finance snapshot"
        subtitle="Kokomo’s computed split for this booking."
        action={
          <Button size="sm" variant="secondary" onClick={onRecompute}>
            <Icon name="refresh" size={14} /> Recompute
          </Button>
        }
      />

      {overrides.length > 0 && (
        <div className="flex items-start gap-2 rounded-xl bg-status-trip/10 border border-status-trip/30 px-3.5 py-2.5 mb-4">
          <Icon name="info" size={15} className="text-status-trip shrink-0 mt-0.5" />
          <p className="text-xs text-text-slate">
            {overrides.length} manual override{overrides.length === 1 ? '' : 's'} apply to this
            booking. Overridden lines are marked below.
          </p>
        </div>
      )}

      {/*
        Sequential waterfall in the order the backend actually calculates it:
          owner_gross = net − processing − staff − incidentals
          owed        = owner_gross − kokomo + marina + fuel − expenses
        Marina and fuel are REIMBURSEMENTS to the owner (+), not deductions —
        showing them as costs (as an earlier revision did) misstates the payout.
      */}
      <div className="max-w-2xl">
        <Line label="Base rate" value={money(finance.baseRate)} />
        <Line
          label="Discount"
          value={finance.discountAmount ? `− ${money(finance.discountAmount)}` : money(0)}
          negative={!!finance.discountAmount}
          {...ov('discount')}
        />
        <Line label="Net base rate" value={money(finance.netBaseRate)} strong />

        <Line
          label="Processing fee"
          value={finance.processingFee ? `− ${money(finance.processingFee)}` : money(0)}
          negative={!!finance.processingFee}
          {...ov('processingFee')}
        />
        <Line
          label="Staff cost"
          value={finance.staffCost ? `− ${money(finance.staffCost)}` : money(0)}
          negative={!!finance.staffCost}
        />
        <Line
          label="Incidentals"
          value={finance.incidentals ? `− ${money(finance.incidentals)}` : money(0)}
          negative={!!finance.incidentals}
        />
        <Line
          label="Owner gross"
          value={money(finance.ownerGross)}
          strong
          hint="Revenue after direct costs"
        />

        <Line
          label="Kokomo share"
          value={finance.kokomoShare ? `− ${money(finance.kokomoShare)}` : money(0)}
          negative={!!finance.kokomoShare}
          {...ov('kokomoShare')}
        />
        <Line
          label="Marina reimbursement"
          value={finance.marinaCommonsCharge ? `+ ${money(finance.marinaCommonsCharge)}` : money(0)}
          {...ov('marinaCommonsCharge')}
        />
        <Line
          label="Fuel reimbursement"
          value={finance.fuelCost ? `+ ${money(finance.fuelCost)}` : money(0)}
          {...ov('fuelCost')}
        />
        <Line
          label="Ledger expenses"
          value={finance.totalExpenses ? `− ${money(finance.totalExpenses)}` : money(0)}
          negative={!!finance.totalExpenses}
        />
        {finance.otherAdjustments ? (
          <Line label="Other adjustments" value={money(finance.otherAdjustments)} />
        ) : null}
        <Line
          label="Amount owed to owner"
          value={money(finance.totalOwedToOwner)}
          strong
          highlight
        />
      </div>
      {finance.lastSyncedAt && (
        <p className="mt-4 text-xs text-text-muted flex items-center gap-1.5">
          <Icon name="refresh" size={13} />
          Last synced {formatDateTime(finance.lastSyncedAt)}
        </p>
      )}
    </Card>
  )
}

/**
 * This booking's ledger — the money history behind its payout.
 *
 * Wired to the real expense-ledger endpoints (not the booking payload's own
 * `ledger_entries`, which has no create/edit/void path), sharing the exact
 * table, create/edit modal and void dialog used by the org-wide ledger at
 * /ledger/entries, so a row looks and behaves the same in both places.
 */
function LedgerTab({ bookingId, yachtId, entries, loading, error, onChanged }) {
  const toast = useToast()
  const [editing, setEditing] = useState(null) // null | { entry: null | entry }
  const [voiding, setVoiding] = useState(null)
  const [voidBusy, setVoidBusy] = useState(false)
  const [voidError, setVoidError] = useState('')

  const categorySuggestions = knownCategories(entries)

  async function confirmVoid() {
    setVoidBusy(true)
    setVoidError('')
    try {
      await voidLedgerEntry(voiding.id)
      toast.success('Entry voided', `“${voiding.expenseItem}” is kept for history but no longer counts.`)
      setVoiding(null)
      onChanged()
    } catch (err) {
      setVoidError(err?.message || 'Failed to void the entry.')
    } finally {
      setVoidBusy(false)
    }
  }

  return (
    <Card className="!p-0 overflow-hidden">
      <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-divider-blue">
        <div>
          <h3 className="text-navy font-semibold">Ledger entries</h3>
          <p className="text-text-muted text-xs mt-0.5">Every charge and credit recorded against this booking.</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link to={`/ledger/snapshots/${bookingId}`}>
            <Button size="sm" variant="secondary">
              <Icon name="chart" size={14} /> View snapshot
            </Button>
          </Link>
          <Button size="sm" variant="primary" onClick={() => setEditing({ entry: null })}>
            <Icon name="plus" size={14} /> Add entry
          </Button>
        </div>
      </div>

      {error ? (
        <div className="px-5 pb-5">
          <EmptyState icon="warning" title="Couldn’t load the ledger" hint={error} />
        </div>
      ) : loading ? (
        <div className="py-10 flex items-center justify-center gap-2 text-text-muted text-sm">
          <Icon name="refresh" size={15} className="animate-spin" /> Loading ledger…
        </div>
      ) : entries.length === 0 ? (
        <div className="px-5 pb-5">
          <EmptyState
            icon="wallet"
            title="No ledger entries"
            hint="No money movements recorded for this booking yet."
            action={
              <Button variant="primary" onClick={() => setEditing({ entry: null })}>
                <Icon name="plus" size={16} /> Add the first entry
              </Button>
            }
          />
        </div>
      ) : (
        <LedgerEntryTable
          entries={entries}
          showBookingColumn={false}
          onEdit={(entry) => setEditing({ entry })}
          onVoid={(entry) => {
            setVoidError('')
            setVoiding(entry)
          }}
        />
      )}

      {editing && (
        <LedgerEntryModal
          open
          entry={editing.entry}
          bookingId={bookingId}
          yachtId={yachtId}
          lockBooking
          categorySuggestions={categorySuggestions}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setEditing(null)
            toast.success(
              editing.entry ? 'Entry updated' : 'Entry added',
              `${saved.expenseItem} — recompute this booking to apply it to the payout.`
            )
            onChanged()
          }}
        />
      )}

      <VoidEntryDialog
        entry={voiding}
        open={Boolean(voiding)}
        onClose={() => {
          setVoiding(null)
          setVoidError('')
        }}
        onConfirm={confirmVoid}
        busy={voidBusy}
        error={voidError}
      />
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Admin review panel
// ---------------------------------------------------------------------------

function Switch({ checked, onChange, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={[
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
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

function ReviewPanel({ bookingId, review, onSaved }) {
  const [reviewed, setReviewed] = useState(review.reviewed)
  const [notes, setNotes] = useState(review.internalNotes)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedFlash, setSavedFlash] = useState(false)

  // After a save, onSaved() lifts the new review into the parent, which flows
  // back here as `review`; the local state already matches, so `dirty` clears
  // on its own. (The prop only ever changes through this panel's own save.)
  const dirty = reviewed !== review.reviewed || notes !== review.internalNotes

  async function handleSave() {
    setSaving(true)
    setError('')
    try {
      const updated = await reviewBooking(bookingId, { reviewed, internalNotes: notes })
      onSaved(updated)
      setSavedFlash(true)
      setTimeout(() => setSavedFlash(false), 2500)
    } catch (err) {
      setError(err?.message || 'Failed to save review.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card lifted>
      <CardHeader
        title="Admin review"
        subtitle="Mark this booking reviewed and leave an internal note."
        action={
          review.reviewed ? (
            <Badge variant="success">
              <Icon name="check" size={12} /> Reviewed
            </Badge>
          ) : (
            <Badge variant="warn">Unreviewed</Badge>
          )
        }
      />

      {error && (
        <div className="flex items-center gap-2 px-3 py-2 mb-3 rounded-xl bg-status-offline/10 text-status-offline text-sm">
          <Icon name="warning" size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 rounded-xl bg-shell/60 border border-divider-blue/60 px-3.5 py-3 mb-3">
        <div>
          <div className="text-sm font-medium text-navy">Reviewed</div>
          <div className="text-xs text-text-muted">Confirms you’ve checked this booking.</div>
        </div>
        <Switch checked={reviewed} onChange={setReviewed} disabled={saving} />
      </div>

      <Textarea
        label="Internal notes"
        placeholder="Add a note for the team (only visible to admins)…"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        disabled={saving}
      />

      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-xs text-text-muted">
          {savedFlash ? (
            <span className="inline-flex items-center gap-1 text-status-available font-medium">
              <Icon name="check" size={14} /> Saved
            </span>
          ) : review.reviewedAt ? (
            <>
              By <span className="font-medium text-text-slate">{review.reviewedBy || 'admin'}</span> ·{' '}
              {formatDateTime(review.reviewedAt)}
            </>
          ) : (
            'Not yet reviewed'
          )}
        </span>
        <Button variant="primary" size="sm" onClick={handleSave} disabled={saving || !dirty}>
          {saving && <Icon name="refresh" size={14} className="animate-spin" />}
          Save review
        </Button>
      </div>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function BookingDetailPage() {
  const { bookingId } = useParams()
  const navigate = useNavigate()

  const [b, setB] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Overrides live on a separate endpoint from the booking itself.
  const [overrides, setOverrides] = useState([])
  const [overridesLoading, setOverridesLoading] = useState(true)
  const [overridesError, setOverridesError] = useState('')
  const [recomputeOpen, setRecomputeOpen] = useState(false)

  // Ledger entries live on their own endpoint too (the booking payload's own
  // ledger_entries has no create/edit/void path) — lifted here rather than
  // into LedgerTab so the tab label can show a live count.
  const [ledger, setLedger] = useState([])
  const [ledgerLoading, setLedgerLoading] = useState(true)
  const [ledgerError, setLedgerError] = useState('')

  // Global rules power the "global X → override Y" annotations.
  const financeConfig = useOptionalFinanceConfig()
  const globalRules = financeConfig?.rules ?? []
  // Fuel isn't a financial rule, so a fuel override compares against fuel settings.
  const fuelSettings = financeConfig?.fuelSettings ?? null

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setB(await getBooking(bookingId))
    } catch (err) {
      setError(err?.message || 'Failed to load booking.')
    } finally {
      setLoading(false)
    }
  }, [bookingId])

  const loadOverrides = useCallback(async () => {
    setOverridesLoading(true)
    setOverridesError('')
    try {
      const res = await listBookingOverrides(bookingId)
      setOverrides(res.overrides)
    } catch (err) {
      // A booking with no overrides may 404 rather than return an empty list.
      if (err?.status === 404) setOverrides([])
      else setOverridesError(err?.message || 'Failed to load overrides.')
    } finally {
      setOverridesLoading(false)
    }
  }, [bookingId])

  const loadLedger = useCallback(async () => {
    setLedgerLoading(true)
    setLedgerError('')
    try {
      // The endpoint now paginates by default — a single booking's history is
      // never going to approach this, so request one large page rather than
      // building pagination UI for a list that's realistically always short.
      const res = await listLedgerEntries({ bookingId, limit: 500 })
      setLedger(res.entries)
    } catch (err) {
      setLedgerError(err?.message || 'Failed to load the ledger.')
    } finally {
      setLedgerLoading(false)
    }
  }, [bookingId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() flips the loading flag for this fetch
    load()
  }, [load])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loadOverrides() flips its own loading flag
    loadOverrides()
  }, [loadOverrides])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loadLedger() flips its own loading flag
    loadLedger()
  }, [loadLedger])

  if (loading) {
    return (
      <div className="py-24 flex items-center justify-center gap-2 text-text-muted">
        <Icon name="refresh" size={18} className="animate-spin" />
        <span>Loading booking…</span>
      </div>
    )
  }

  if (error || !b) {
    return (
      <EmptyState
        icon="warning"
        title="Couldn’t load booking"
        hint={error || 'Booking not found.'}
        action={
          <Button variant="primary" onClick={() => navigate('/bookings')}>
            <Icon name="chevronLeft" size={16} /> Back to bookings
          </Button>
        }
      />
    )
  }

  const { mapping, finance } = b

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Bookings', to: '/bookings' }, { label: `#${b.id}` }]}
        title={mapping.yachtName}
        subtitle={[b.tourType, b.startAt && formatDate(b.startAt)].filter(Boolean).join(' · ') || 'Booking detail'}
        actions={
          <>
            {b.dashboardUrl && (
              <a href={b.dashboardUrl} target="_blank" rel="noreferrer">
                <Button variant="secondary">
                  <Icon name="external" size={16} /> Open in FareHarbor
                </Button>
              </a>
            )}
            <Button variant="primary" onClick={() => setRecomputeOpen(true)}>
              <Icon name="refresh" size={16} /> Recompute finance
            </Button>
          </>
        }
      />

      {/* Admin flag banner */}
      {finance?.requiresAdminFlag && (
        <div className="flex items-start gap-3 rounded-2xl bg-status-trip/10 border border-status-trip/30 px-4 py-3 mb-4">
          <Icon name="warning" size={18} className="text-status-trip shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-navy text-sm">This booking needs admin attention</div>
            {finance.adminMessage && <div className="text-sm text-text-slate mt-0.5">{finance.adminMessage}</div>}
          </div>
        </div>
      )}

      {/* Summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <Stat label="Source">
          <Badge variant={STATUS_VARIANT[b.source] || 'default'}>{b.source || '—'}</Badge>
        </Stat>
        <Stat label="Status">
          <Badge variant={bookingVariant(b.status)}>{b.status || '—'}</Badge>
        </Stat>
        <Stat label="Owed to owner">
          <div className="text-xl font-bold text-navy tabular-nums">
            {money(finance?.totalOwedToOwner)}
          </div>
        </Stat>
        <Stat label="Review">
          {b.review.reviewed ? (
            <Badge variant="success">
              <Icon name="check" size={12} /> Reviewed
            </Badge>
          ) : (
            <Badge variant="warn">Unreviewed</Badge>
          )}
        </Stat>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-4">
          {/* Yacht & owner mapping */}
          <Card>
            <CardHeader
              title="Yacht & owner"
              action={
                mapping.matched ? (
                  <Badge variant="success">
                    <Icon name="check" size={12} /> Matched
                  </Badge>
                ) : (
                  <Badge variant="danger">Unmatched</Badge>
                )
              }
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
              <Field
                label="Yacht"
                value={
                  mapping.yachtId ? (
                    <Link to={`/yachts/${mapping.yachtId}`} className="text-navy font-medium hover:underline">
                      {mapping.yachtName}
                    </Link>
                  ) : (
                    mapping.yachtName
                  )
                }
              />
              <Field
                label="Owner"
                value={
                  mapping.ownerId ? (
                    <Link to={`/owners/${mapping.ownerId}`} className="text-navy font-medium hover:underline">
                      {mapping.ownerName}
                    </Link>
                  ) : mapping.ownerName && mapping.ownerName !== '—' ? (
                    mapping.ownerName
                  ) : (
                    <span className="text-status-offline">Unmatched</span>
                  )
                }
              />
            </div>
          </Card>

          <Tabs
            tabs={[
              { value: 'overview', label: 'Overview', content: <OverviewTab b={b} /> },
              {
                value: 'finance',
                label: overrides.length ? `Finance (${overrides.length} overrides)` : 'Finance',
                content: (
                  <FinanceTab
                    finance={finance}
                    overrides={overrides}
                    globalRules={globalRules}
                    fuelSettings={fuelSettings}
                    onRecompute={() => setRecomputeOpen(true)}
                  />
                ),
              },
              {
                value: 'ledger',
                label: ledgerLoading ? 'Ledger' : `Ledger (${ledger.length})`,
                content: (
                  <LedgerTab
                    bookingId={b.id}
                    yachtId={mapping.yachtId}
                    entries={ledger}
                    loading={ledgerLoading}
                    error={ledgerError}
                    onChanged={loadLedger}
                  />
                ),
              },
            ]}
          />
        </div>

        {/* Sidebar */}
        <div className="space-y-4 lg:sticky lg:top-4">
          <ReviewPanel
            bookingId={b.id}
            review={b.review}
            onSaved={(updated) => setB((prev) => ({ ...prev, review: updated }))}
          />

          <BookingOverridesPanel
            bookingId={b.id}
            overrides={overrides}
            globalRules={globalRules}
            fuelSettings={fuelSettings}
            loading={overridesLoading}
            error={overridesError}
            onChanged={loadOverrides}
          />

          <Card>
            <CardHeader title="Reference" />
            <dl>
              <Field label="Booking #" value={b.id} mono />
              <Field label="Source" value={b.source} />
              <Field label="Pricing" value={b.pricingStrategy ? b.pricingStrategy.replace(/_/g, ' ') : '—'} />
              {b.dashboardUrl && (
                <div className="py-2.5">
                  <dt className="text-[11px] uppercase tracking-wide text-text-muted">FareHarbor</dt>
                  <dd className="mt-0.5">
                    <a
                      href={b.dashboardUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-link font-medium hover:underline"
                    >
                      Open dashboard <Icon name="external" size={14} />
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </Card>
        </div>
      </div>

      <RecomputeDialog
        open={recomputeOpen}
        onClose={() => setRecomputeOpen(false)}
        scope="booking"
        bookingId={b.id}
        // Pull the refreshed snapshot, overrides and ledger once the server has
        // recomputed — a recompute can write new delta entries to the ledger.
        onDone={() => {
          load()
          loadOverrides()
          loadLedger()
        }}
      />
    </div>
  )
}
