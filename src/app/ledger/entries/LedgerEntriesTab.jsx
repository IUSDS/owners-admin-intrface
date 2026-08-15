/**
 * Organisation-wide expense ledger.
 *
 * Filters live in the URL so a filtered ledger is a shareable link, and the
 * yacht / booking pages can deep-link straight into the right view.
 *
 * Confirmed by the backend team: `yacht_id`, `entry_type`, `source`,
 * `date_from`/`date_to` and `booking_id` are real server-side filters, and the
 * endpoint paginates via `page`/`limit` (response includes `total_entries` /
 * `total_chargeable_cost` for the *whole* filtered set, not just the page).
 * Those all drive the actual fetch. `category` stays client-side only — it's
 * free text with inconsistent spellings ("Incidental" vs "Incidentals"), and
 * an exact-match server filter would only catch one of them; the facet chips
 * group spellings together and narrow within the loaded page. The "show
 * voided" toggle is also client-side (no refetch), so switching it stays
 * instant.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Card } from '../../../components/ui/Card.jsx'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import EmptyState from '../../../components/ui/EmptyState.jsx'
import { useToast } from '../../../components/ui/Toast.jsx'
import useAsync from '../../../hooks/useAsync.js'
import { listLedgerEntries, voidLedgerEntry } from '../../../api/ledger.js'
import LedgerSummaryStrip from './LedgerSummaryStrip.jsx'
import LedgerFilters from './LedgerFilters.jsx'
import CategoryFacets from './CategoryFacets.jsx'
import LedgerEntryTable from './LedgerEntryTable.jsx'
import LedgerEntryModal from './LedgerEntryModal.jsx'
import VoidEntryDialog from './VoidEntryDialog.jsx'
import { buildCategoryFacets, categoryKey, knownCategories } from './categories.js'

const PAGE_SIZE = 50
// Booking ID is a real server filter now, so it refetches rather than just
// narrowing what's loaded — debounced so it doesn't fire on every keystroke.
const BOOKING_ID_DEBOUNCE_MS = 350

/** Sort newest first, falling back to created_at when expense_date is a zero date. */
function entryTime(e) {
  const raw = e.expenseDate && !String(e.expenseDate).startsWith('0000-00-00')
    ? e.expenseDate
    : e.createdAt
  const t = new Date(String(raw ?? '').replace(' ', 'T')).getTime()
  return Number.isNaN(t) ? 0 : t
}

export default function LedgerEntriesTab() {
  const toast = useToast()
  const [params, setParams] = useSearchParams()

  // URL is the source of truth for every filter.
  const filters = useMemo(
    () => ({
      bookingId: params.get('booking_id') ?? '',
      yachtId: params.get('yacht_id') ?? '',
      entryType: params.get('entry_type') ?? '',
      source: params.get('source') ?? '',
      category: params.get('category') ?? '',
      dateFrom: params.get('date_from') ?? '',
      dateTo: params.get('date_to') ?? '',
    }),
    [params]
  )
  const showVoided = params.get('voided') === '1'

  const [yachtSelection, setYachtSelection] = useState(null)
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null) // null | { entry }
  const [voiding, setVoiding] = useState(null)
  const [voidBusy, setVoidBusy] = useState(false)
  const [voidError, setVoidError] = useState('')

  // Debounced booking-ID query — see header note on why this one hits the server.
  const [bookingIdQuery, setBookingIdQuery] = useState(filters.bookingId)
  useEffect(() => {
    const t = setTimeout(() => setBookingIdQuery(filters.bookingId), BOOKING_ID_DEBOUNCE_MS)
    return () => clearTimeout(t)
  }, [filters.bookingId])

  function writeParams(next, extra = {}) {
    const p = new URLSearchParams()
    const all = {
      booking_id: next.bookingId,
      yacht_id: next.yachtId,
      entry_type: next.entryType,
      source: next.source,
      category: next.category,
      date_from: next.dateFrom,
      date_to: next.dateTo,
      voided: showVoided ? '1' : '',
      ...extra,
    }
    Object.entries(all).forEach(([k, v]) => {
      if (v) p.set(k, v)
    })
    setParams(p, { replace: true })
    setPage(1)
  }

  // Real server-side pagination + filtering. `category` and the voided toggle
  // are deliberately excluded — see header note.
  const fetcher = useCallback(
    () =>
      listLedgerEntries({
        yachtId: filters.yachtId || undefined,
        bookingId: bookingIdQuery.trim() || undefined,
        entryType: filters.entryType || undefined,
        source: filters.source || undefined,
        dateFrom: filters.dateFrom || undefined,
        dateTo: filters.dateTo || undefined,
        page,
        limit: PAGE_SIZE,
      }),
    [filters.yachtId, bookingIdQuery, filters.entryType, filters.source, filters.dateFrom, filters.dateTo, page]
  )

  const { data: list, loading, error, reload } = useAsync(fetcher, null)

  // The current server page only — NOT the whole filtered set. Category
  // facets and their counts describe this page, not the organisation.
  const pageEntries = useMemo(
    () => [...(list?.entries ?? [])].sort((a, b) => entryTime(b) - entryTime(a)),
    [list]
  )

  const facets = useMemo(
    () => buildCategoryFacets(pageEntries.filter((e) => showVoided || e.status !== 'voided')),
    [pageEntries, showVoided]
  )
  const categorySuggestions = useMemo(() => knownCategories(pageEntries), [pageEntries])

  // Category + voided-visibility narrow within this page only (see header
  // note); entry type / source are re-checked here too as a safety net in
  // case the server ever returns something outside the requested filter.
  const visible = useMemo(
    () =>
      pageEntries.filter((e) => {
        if (!showVoided && e.status === 'voided') return false
        if (filters.entryType && e.entryType !== filters.entryType) return false
        if (filters.source && e.source !== filters.source) return false
        if (filters.category && categoryKey(e.category) !== filters.category) return false
        return true
      }),
    [pageEntries, filters.entryType, filters.source, filters.category, showVoided]
  )

  const totalPages = list?.totalPages ?? 1
  const totalEntries = list?.totalEntries ?? 0
  const limit = list?.limit || PAGE_SIZE
  const from = totalEntries === 0 ? 0 : (page - 1) * limit + 1
  const to = Math.min(page * limit, totalEntries)

  const anyActive = Object.values(filters).some(Boolean) || showVoided
  const pageOnlyFiltered = visible.length !== pageEntries.length

  async function confirmVoid() {
    setVoidBusy(true)
    setVoidError('')
    try {
      await voidLedgerEntry(voiding.id)
      toast.success('Entry voided', `“${voiding.expenseItem}” is kept for history but no longer counts.`)
      setVoiding(null)
      reload()
    } catch (err) {
      setVoidError(err?.message || 'Failed to void the entry.')
    } finally {
      setVoidBusy(false)
    }
  }

  function clearAll() {
    setYachtSelection(null)
    setBookingIdQuery('')
    setParams(new URLSearchParams(), { replace: true })
    setPage(1)
  }

  return (
    <div>
      <div className="flex items-center justify-end gap-2 mb-4">
        <Button variant="secondary" onClick={reload}>
          <Icon name="refresh" size={16} /> Refresh
        </Button>
        <Button variant="primary" onClick={() => setEditing({ entry: null })}>
          <Icon name="plus" size={16} /> Add entry
        </Button>
      </div>

      <LedgerSummaryStrip list={list} loading={loading} filtered={anyActive} />

      <Card className="!p-0 overflow-hidden">
        <LedgerFilters
          values={filters}
          onChange={writeParams}
          onClear={clearAll}
          yachtSelection={yachtSelection}
          onYachtSelect={(opt) => {
            setYachtSelection(opt)
            writeParams({ ...filters, yachtId: opt?.value ?? '' })
          }}
          showVoided={showVoided}
          onToggleVoided={(on) => writeParams(filters, { voided: on ? '1' : '' })}
          anyActive={anyActive}
        />

        {facets.length > 0 && (
          <div className="px-4 py-3 border-b border-divider-blue">
            <CategoryFacets
              facets={facets}
              selected={filters.category}
              onSelect={(key) => writeParams({ ...filters, category: key })}
              total={pageEntries.filter((e) => showVoided || e.status !== 'voided').length}
            />
          </div>
        )}

        {error ? (
          <EmptyState
            icon="warning"
            title="Couldn’t load the ledger"
            hint={
              filters.yachtId
                ? error
                : `${error} — if the ledger requires a filter, pick a yacht above to load its entries.`
            }
            action={
              <Button variant="primary" onClick={reload}>
                <Icon name="refresh" size={16} /> Try again
              </Button>
            }
          />
        ) : loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-text-muted">
            <Icon name="refresh" size={18} className="animate-spin" />
            <span>Loading ledger entries…</span>
          </div>
        ) : pageEntries.length === 0 ? (
          <EmptyState
            icon="book"
            title="No ledger entries"
            hint={
              anyActive
                ? 'Nothing matches these filters yet.'
                : 'Entries appear here as expenses are recorded and bookings are recomputed.'
            }
            action={
              anyActive ? (
                <Button variant="secondary" onClick={clearAll}>
                  <Icon name="close" size={16} /> Clear all
                </Button>
              ) : (
                <Button variant="primary" onClick={() => setEditing({ entry: null })}>
                  <Icon name="plus" size={16} /> Add the first entry
                </Button>
              )
            }
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon="search"
            title="No entries match on this page"
            hint="Nothing on this page matches the category or voided-visibility filter. Try another page, clear the category, or show voided entries."
            action={
              <Button variant="secondary" onClick={clearAll}>
                <Icon name="close" size={16} /> Clear all
              </Button>
            }
          />
        ) : (
          <LedgerEntryTable
            entries={visible}
            onEdit={(entry) => setEditing({ entry })}
            onVoid={(entry) => {
              setVoidError('')
              setVoiding(entry)
            }}
          />
        )}

        {!loading && !error && pageEntries.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-divider-blue text-sm text-text-muted">
            <span>
              Showing <span className="font-semibold text-text-slate">{from}–{to}</span> of{' '}
              <span className="font-semibold text-text-slate">{totalEntries}</span> entries
              {pageOnlyFiltered && (
                <> · <span className="font-semibold text-text-slate">{visible.length}</span> shown on this page</>
              )}
            </span>
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  <Icon name="chevronLeft" size={16} /> Prev
                </Button>
                <span className="px-1 whitespace-nowrap">
                  Page {page} / {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next <Icon name="chevronRight" size={16} />
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>

      {editing && (
        <LedgerEntryModal
          open
          entry={editing.entry}
          categorySuggestions={categorySuggestions}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setEditing(null)
            toast.success(
              editing.entry ? 'Entry updated' : 'Entry added',
              `${saved.expenseItem} — recompute the booking to apply it to the payout.`
            )
            reload()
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
    </div>
  )
}
