/**
 * Create a payout batch — three steps, one perceived action.
 *
 * The API splits this into two calls with nothing joining them: `POST /payouts/`
 * makes an empty container, and `POST /payouts/{id}/items` fills it. Nothing
 * deletes an abandoned empty container. Exposed as two separate admin actions,
 * that design guarantees a payout list steadily filling with empty drafts that
 * can only be cleared by cancelling them with a written reason.
 *
 * So the wizard treats "create a payout" as one job:
 *
 *  1. **Scope** — owner and date range. Nothing is written yet, and existing
 *     batches for that owner are checked for an overlapping range first.
 *  2. **Select** — the batch is created and its eligible bookings fetched. This
 *     is the only moment an empty batch exists.
 *  3. **Commit** — bookings are added and the per-booking result reconciled.
 *
 * Abandoning between 2 and 3 is the dangerous path, so it is covered three ways:
 * the modal is not dismissible by backdrop or Escape, closing asks what to do
 * with the empty batch, and the batch id is written to `localStorage` first so a
 * crashed or closed tab can still offer to recover it.
 */
import { useCallback, useMemo, useRef, useState } from 'react'
import Modal from '../../components/ui/Modal.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import { Input } from '../../components/ui/Input.jsx'
import { Combobox } from '../../components/ui/Dropdown.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import EligibleBookingsTable from './EligibleBookingsTable.jsx'
import { STATUS } from './payoutStatus.js'
import {
  addPayoutItems,
  cancelPayoutBatch,
  createPayoutBatch,
  getEligibleBookings,
  listPayoutBatches,
} from '../../api/payouts.js'
import { listOwners } from '../../api/owners.js'
import { formatMoney } from '../../lib/money.js'
import { useToast } from '../../components/ui/Toast.jsx'

const ORPHAN_KEY = 'payouts.unfinishedBatch'

/** Statuses that still hold their bookings, so an overlapping range would clash. */
const OPEN_STATUSES = [STATUS.DRAFT, STATUS.PENDING_REVIEW, STATUS.APPROVED, STATUS.REOPENED, STATUS.PAID]

function rangesOverlap(aFrom, aTo, bFrom, bTo) {
  if (!aFrom || !aTo || !bFrom || !bTo) return false
  return aFrom <= bTo && bFrom <= aTo
}

export default function PayoutCreateWizard({ open, onClose, onCreated }) {
  const toast = useToast()

  const [step, setStep] = useState('scope') // scope | select | abandon
  const [owner, setOwner] = useState(null)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const [batch, setBatch] = useState(null)
  const [bookings, setBookings] = useState([])
  const [selected, setSelected] = useState(() => new Set())
  const [overlaps, setOverlaps] = useState([])

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [results, setResults] = useState(null)

  // Guards a double-click on "Find bookings" from creating two batches.
  const creatingRef = useRef(false)

  const reset = useCallback(() => {
    setStep('scope')
    setOwner(null)
    setFromDate('')
    setToDate('')
    setBatch(null)
    setBookings([])
    setSelected(new Set())
    setOverlaps([])
    setBusy(false)
    setError('')
    setResults(null)
    // creatingRef is deliberately not touched here: reset() runs during render,
    // and the in-flight guard is always cleared by findBookings' own `finally`.
  }, [])

  // Reset when the wizard opens. Done during render rather than in an effect so
  // it does not cascade a second render before the first paint.
  const [prevOpen, setPrevOpen] = useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) reset()
  }

  const ownerFetcher = useCallback(async (q) => {
    const { owners } = await listOwners({ page: 1, limit: 10, search: q })
    return owners.map((o) => ({ value: o.id, label: o.name, hint: o.email || o.username }))
  }, [])

  const datesValid = Boolean(fromDate && toDate && fromDate <= toDate)

  const selectedBookings = useMemo(
    () => bookings.filter((b) => selected.has(b.bookingId)),
    [bookings, selected]
  )
  const selectedTotal = selectedBookings.reduce((sum, b) => sum + (b.ownerOwedAmount ?? 0), 0)

  /** Step 1 → 2. Creates the batch, then loads what can go in it. */
  async function findBookings() {
    if (creatingRef.current) return
    creatingRef.current = true
    setBusy(true)
    setError('')
    try {
      // Warn — but do not block — on an overlapping range for this owner. The
      // backend protects at booking level, not batch level, so an overlap is
      // legal; it is just very often a mistake.
      try {
        const { batches } = await listPayoutBatches({ limit: 100, offset: 0 })
        setOverlaps(
          batches.filter(
            (b) =>
              b.ownerId === owner.value &&
              OPEN_STATUSES.includes(b.status) &&
              rangesOverlap(fromDate, toDate, b.fromDate, b.toDate)
          )
        )
      } catch {
        setOverlaps([])
      }

      const created = await createPayoutBatch({
        ownerId: owner.value,
        fromDate,
        toDate,
      })
      if (!created?.id) throw new Error('The server did not return a payout batch id.')

      // Recorded BEFORE the next request, so a crash here is still recoverable.
      localStorage.setItem(
        ORPHAN_KEY,
        JSON.stringify({ id: created.id, batchNumber: created.batchNumber, ownerName: owner.label })
      )
      setBatch(created)

      const eligible = await getEligibleBookings(created.id)
      setBookings(eligible.bookings)
      setSelected(new Set(eligible.bookings.filter((b) => b.eligible).map((b) => b.bookingId)))
      setStep('select')
    } catch (err) {
      setError(err?.message || 'Could not prepare the payout.')
    } finally {
      setBusy(false)
      creatingRef.current = false
    }
  }

  /** Step 2 → done. Adds the selected bookings and reconciles the response. */
  async function commit() {
    setBusy(true)
    setError('')
    try {
      const sent = [...selected]
      const res = await addPayoutItems(batch.id, sent)

      const added = res.results.filter((r) => r.status === 'added')
      const rejected = res.results.filter((r) => r.status !== 'added')
      // A booking the server never mentioned is neither added nor rejected —
      // treat it as unaccounted rather than assuming it worked.
      const mentioned = new Set(res.results.map((r) => r.bookingId))
      const unaccounted = sent.filter((id) => !mentioned.has(id))

      localStorage.removeItem(ORPHAN_KEY)

      if (rejected.length || unaccounted.length) {
        setResults({ added, rejected, unaccounted })
        toast.warn(
          'Payout created with some bookings missing',
          `${added.length} added, ${rejected.length + unaccounted.length} not added.`
        )
      } else {
        toast.success(
          `Payout ${batch.batchNumber || ''} created`.trim(),
          `${added.length} booking${added.length === 1 ? '' : 's'} added.`
        )
      }
      onCreated?.(batch.id)
    } catch (err) {
      setError(err?.message || 'Could not add the bookings to this payout.')
    } finally {
      setBusy(false)
    }
  }

  /** Closing with an empty batch already created. */
  async function discardBatch() {
    setBusy(true)
    try {
      await cancelPayoutBatch(batch.id, 'Abandoned before any bookings were added')
      localStorage.removeItem(ORPHAN_KEY)
      toast.info('Empty payout cancelled', batch.batchNumber || '')
      onClose?.()
    } catch (err) {
      // Cancelling can legitimately fail; the batch still exists either way, so
      // point at it rather than pretending it is gone.
      toast.error('Could not cancel the empty payout', err?.message || '')
      onCreated?.(batch.id)
    } finally {
      setBusy(false)
    }
  }

  function requestClose() {
    if (busy) return
    // An empty batch exists only between step 2 and commit.
    if (batch && step === 'select') setStep('abandon')
    else onClose?.()
  }

  const toggle = useCallback((id) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const eligibleCount = bookings.filter((b) => b.eligible).length

  return (
    <Modal
      open={open}
      onClose={requestClose}
      onRequestClose={requestClose}
      dismissible={false}
      size="lg"
      title={
        step === 'abandon'
          ? 'Discard this payout?'
          : step === 'select'
            ? `Select bookings${batch?.batchNumber ? ` · ${batch.batchNumber}` : ''}`
            : 'New payout'
      }
      footer={
        step === 'abandon' ? (
          <>
            <Button variant="secondary" onClick={() => setStep('select')} disabled={busy}>
              Keep working
            </Button>
            <Button variant="danger" onClick={discardBatch} disabled={busy}>
              {busy && <Icon name="refresh" size={16} className="animate-spin" />}
              Cancel the empty payout
            </Button>
          </>
        ) : step === 'select' ? (
          <>
            <Button variant="secondary" onClick={requestClose} disabled={busy}>
              Close
            </Button>
            <Button
              onClick={commit}
              disabled={busy}
              disabledReason={
                busy ? '' : selected.size === 0 ? 'Select at least one booking to add to this payout.' : ''
              }
            >
              {busy && <Icon name="refresh" size={16} className="animate-spin" />}
              Add {selected.size || ''} booking{selected.size === 1 ? '' : 's'}
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={requestClose} disabled={busy}>
              Cancel
            </Button>
            <Button
              onClick={findBookings}
              disabled={busy}
              disabledReason={
                busy
                  ? ''
                  : !owner
                    ? 'Choose the owner this payout is for.'
                    : !fromDate || !toDate
                      ? 'Set the booking date range this payout covers.'
                      : !datesValid
                        ? 'The end date must be on or after the start date.'
                        : ''
              }
            >
              {busy && <Icon name="refresh" size={16} className="animate-spin" />}
              Find bookings <Icon name="arrowRight" size={16} />
            </Button>
          </>
        )
      }
    >
      <div className="space-y-4">
        {error && (
          <div role="alert" className="rounded-xl px-3 py-2 bg-status-offline/10 text-status-offline text-sm">
            {error}
          </div>
        )}

        {step === 'scope' && (
          <>
            <p className="text-sm text-text-slate">
              A payout batch covers one owner&rsquo;s bookings over a date range. Nothing is created
              until you continue.
            </p>
            <Combobox
              label="Owner"
              value={owner}
              onSelect={setOwner}
              onClear={() => setOwner(null)}
              fetcher={ownerFetcher}
              placeholder="Search owners by name…"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Bookings from"
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(e) => setFromDate(e.target.value)}
              />
              <Input
                label="Bookings to"
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
            {fromDate && toDate && !datesValid && (
              <p className="text-xs text-status-offline">The end date must be on or after the start date.</p>
            )}
            <p className="text-xs text-text-muted">
              The range filters bookings by their own dates, not by when they were paid. Bookings
              already inside another payout are excluded automatically.
            </p>
          </>
        )}

        {step === 'select' && (
          <>
            {overlaps.length > 0 && (
              <div className="flex items-start gap-2 rounded-xl px-3 py-2.5 bg-status-trip/10 text-sm text-text-slate">
                <Icon name="warning" size={16} className="shrink-0 mt-0.5 text-status-trip" />
                <span>
                  This owner already has {overlaps.length} payout
                  {overlaps.length === 1 ? '' : 's'} covering an overlapping date range (
                  {overlaps.map((b) => b.batchNumber).filter(Boolean).join(', ')}). Bookings already
                  used are excluded below, so this is safe — but check the range is what you meant.
                </span>
              </div>
            )}

            {bookings.length === 0 ? (
              <EmptyState
                icon="calendar"
                title="No bookings in this range"
                hint="This owner has no bookings with a finance snapshot between those dates. Close this and try a wider range — the empty payout will be cancelled for you."
              />
            ) : eligibleCount === 0 ? (
              <>
                <EmptyState
                  icon="ban"
                  title="No bookings can be added"
                  hint="Every booking in this range is already in another payout, or is not yet eligible for payment."
                />
                <EligibleBookingsTable
                  bookings={bookings}
                  selected={selected}
                  onToggle={toggle}
                  onSelectAll={() => {}}
                  onClearAll={() => {}}
                  busy={busy}
                />
              </>
            ) : (
              <>
                <EligibleBookingsTable
                  bookings={bookings}
                  selected={selected}
                  onToggle={toggle}
                  onSelectAll={() =>
                    setSelected(new Set(bookings.filter((b) => b.eligible).map((b) => b.bookingId)))
                  }
                  onClearAll={() => setSelected(new Set())}
                  busy={busy}
                />

                <div
                  className="sticky bottom-0 -mx-5 px-5 py-3 bg-white border-t border-divider-blue flex items-baseline justify-between"
                  aria-live="polite"
                >
                  <span className="text-sm text-text-slate">
                    {selected.size} booking{selected.size === 1 ? '' : 's'} selected
                  </span>
                  <span className="text-right">
                    <span className="block text-lg font-bold text-navy tabular-nums">
                      {formatMoney(selectedTotal)}
                    </span>
                    <span className="block text-[11px] text-text-muted">
                      Preview — the server sets the final total
                    </span>
                  </span>
                </div>
              </>
            )}
          </>
        )}

        {step === 'abandon' && (
          <div className="space-y-3">
            <p className="text-sm text-text-slate">
              Payout <strong className="text-navy">{batch?.batchNumber}</strong> has already been
              created and contains no bookings. There is no way to delete a payout, so an empty one
              will stay in the list until it is cancelled.
            </p>
            <p className="text-sm text-text-slate">
              Cancelling it now keeps the list clean. Its bookings are untouched either way.
            </p>
          </div>
        )}

        {results && (
          <div className="space-y-2 pt-2">
            {results.rejected.map((r) => (
              <div key={r.bookingId} className="text-xs text-status-offline">
                {r.bookingId}: {r.reason || r.status || 'not added'}
              </div>
            ))}
            {results.unaccounted.map((id) => (
              <div key={id} className="text-xs text-status-trip">
                {id}: the server did not report on this booking.
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}
