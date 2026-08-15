/**
 * Ledger filters.
 *
 * Every filter is a URL search param, so a filtered ledger is a shareable link
 * and the yacht / booking pages can deep-link straight into the right view.
 *
 * Server filters (yacht, dates) refetch. Booking ID, entry type, source and
 * category narrow the loaded rows live — the API's filter vocabulary beyond
 * `yacht_id` is unconfirmed (plan Q22), so filtering client-side keeps the
 * result correct whether or not the server honoured the param.
 */
import { useCallback } from 'react'
import Icon from '../../../components/ui/Icon.jsx'
import Button from '../../../components/ui/Button.jsx'
import { Input } from '../../../components/ui/Input.jsx'
import { Dropdown, Combobox } from '../../../components/ui/Dropdown.jsx'
import { listYachts } from '../../../api/yachts.js'

const TYPE_OPTIONS = [
  { value: '', label: 'All types' },
  { value: 'debit', label: 'Debit — reduces the owner' },
  { value: 'credit', label: 'Credit — increases the owner' },
]

const SOURCE_OPTIONS = [
  { value: '', label: 'All sources' },
  { value: 'admin', label: 'Admin — entered by a person' },
  { value: 'system', label: 'System — from a recompute' },
]

export default function LedgerFilters({
  values,
  onChange,
  onClear,
  yachtSelection,
  onYachtSelect,
  showVoided,
  onToggleVoided,
  anyActive,
}) {
  const yachtFetcher = useCallback(
    (q) =>
      listYachts({ search: q }).then((rows) =>
        rows.slice(0, 8).map((y) => ({
          value: y.id,
          label: y.name,
          hint: y.owners?.[0]?.name || 'No owner assigned',
        }))
      ),
    []
  )

  const set = (key) => (v) => onChange({ ...values, [key]: v })

  return (
    <div className="p-4 border-b border-divider-blue space-y-4">
      {/* Booking ID — live filter over loaded rows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div>
          <span className="block text-xs font-medium text-text-muted mb-1">Booking ID</span>
          <div className="relative">
            <Icon
              name="search"
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
            />
            <input
              value={values.bookingId}
              onChange={(e) => set('bookingId')(e.target.value)}
              placeholder="Start typing a booking # to filter instantly…"
              inputMode="numeric"
              className="w-full h-10 pl-9 pr-9 rounded-xl bg-white border border-divider-blue text-sm text-text-slate placeholder:text-text-placeholder focus:outline-none focus:border-border-blue"
            />
            {values.bookingId && (
              <button
                type="button"
                onClick={() => set('bookingId')('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full flex items-center justify-center text-text-muted hover:bg-chip"
                aria-label="Clear booking ID filter"
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </div>
        </div>

        <Combobox
          label="Yacht"
          value={yachtSelection}
          onSelect={onYachtSelect}
          onClear={() => onYachtSelect(null)}
          fetcher={yachtFetcher}
          placeholder="Search a yacht to load its ledger…"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Dropdown label="Entry type" value={values.entryType} onChange={set('entryType')} options={TYPE_OPTIONS} />
        <Dropdown label="Source" value={values.source} onChange={set('source')} options={SOURCE_OPTIONS} />
        <Input
          label="From date"
          type="date"
          value={values.dateFrom}
          onChange={(e) => set('dateFrom')(e.target.value)}
        />
        <Input
          label="To date"
          type="date"
          value={values.dateTo}
          onChange={(e) => set('dateTo')(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-sm text-text-slate cursor-pointer">
          <input
            type="checkbox"
            checked={showVoided}
            onChange={(e) => onToggleVoided(e.target.checked)}
            className="h-4 w-4 rounded border-divider-blue text-navy focus:outline-none focus-visible:ring-2 focus-visible:ring-border-blue/50"
          />
          Show voided entries
        </label>

        {anyActive && (
          <Button type="button" variant="ghost" size="sm" onClick={onClear}>
            <Icon name="close" size={14} /> Clear all
          </Button>
        )}
      </div>
    </div>
  )
}
