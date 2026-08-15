/**
 * The shared report filter bar.
 *
 * One bar serves all seven reports, and its values live in the URL so they
 * survive a tab switch. That is the whole point: set a window once on Earnings
 * and it follows you to Fuel, KC-vs-KYC and the Ledger.
 *
 * The reports do NOT all accept the same filters — the fuel and monthly reports
 * ignore booking status, KC-vs-KYC ignores booking source because the source is
 * its grouping key, and the ledger has three filters of its own. Rather than
 * silently dropping those, an unsupported control is rendered **disabled with
 * the reason attached**, and a filter that is set but unsupported gets an
 * explicit notice. An admin trusting a filter that did nothing is the failure
 * mode this is built to prevent.
 *
 * Reference: OwnersApp.doc/report_module_plan.md §3
 */
import { useId } from 'react'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import { Input } from '../../components/ui/Input.jsx'
import { Dropdown } from '../../components/ui/Dropdown.jsx'
import SegmentedControl from '../../components/ui/SegmentedControl.jsx'
import useReportFilters, {
  BOOKING_STATUS_OPTIONS,
  DATE_PRESETS,
  ENTRY_STATUS_OPTIONS,
  ENTRY_TYPE_OPTIONS,
  FILTER_KEYS,
  FILTER_LABELS,
  SOURCE_OPTIONS,
  detectPreset,
} from '../../hooks/useReportFilters.js'

/** Why a given report can't honour a given filter — shown, not hidden. */
const UNSUPPORTED_REASON = {
  kcVsKyc: {
    bookingSource: 'This report compares both sources, so it can’t be filtered to one.',
  },
  fuelCost: {
    bookingStatus: 'The fuel report doesn’t accept a booking status filter.',
  },
  monthlySummary: {
    bookingStatus: 'The monthly summary doesn’t accept a booking status filter.',
  },
  ledger: {
    bookingSource: 'Ledger entries aren’t tagged with a booking source.',
    bookingStatus: 'Ledger entries carry their own status instead.',
  },
}

function reasonFor(reportKey, filterKey) {
  return UNSUPPORTED_REASON[reportKey]?.[filterKey] || 'This report doesn’t accept this filter.'
}

/** A control plus, when it is unusable here, the reason why. */
function Slot({ supported, reason, children }) {
  const hintId = useId()
  return (
    <div className={supported ? '' : 'opacity-60'}>
      {children({ disabled: !supported, describedBy: supported ? undefined : hintId })}
      {!supported && (
        <p id={hintId} className="mt-1 text-[11px] text-text-muted leading-snug">
          {reason}
        </p>
      )}
    </div>
  )
}

export default function ReportFilterBar({ reportKey, yachts = [], yachtsLoading = false }) {
  const { filters, setFilter, setPreset, clear, activeCount, supports } = useReportFilters()

  const preset = detectPreset(filters)
  const isLedger = reportKey === 'ledger'

  const yachtOptions = [
    { value: '', label: yachtsLoading ? 'Loading yachts…' : 'All yachts' },
    ...yachts.map((y) => ({
      value: y.id,
      label: y.name,
      hint: [y.make, y.year].filter(Boolean).join(' · ') || undefined,
    })),
  ]

  // A yacht filter set from elsewhere (a deep link, or the yacht-performance
  // tab) may point at a yacht that isn't in this owner's list. Show the id
  // rather than falling back to "All yachts", which would misreport the scope.
  const yachtKnown = !filters.yachtId || yachts.some((y) => y.id === filters.yachtId)
  if (!yachtKnown) {
    yachtOptions.push({
      value: filters.yachtId,
      label: `${String(filters.yachtId).slice(0, 8)}…`,
      hint: 'Not among this owner’s yachts',
    })
  }

  // Filters the admin has set that this particular report will ignore.
  const ignored = FILTER_KEYS.filter((k) => filters[k] && !supports(reportKey, k))

  return (
    <div className="rounded-2xl bg-white shadow-card border border-divider-blue/40 p-4 mb-5">
      {/* Date range — presets first, because a range is what these reports are for. */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0">
          <span className="block text-xs font-medium text-text-muted mb-1">Period</span>
          <div className="overflow-x-auto -mx-1 px-1">
            {/* "Custom" appears only once the dates stop matching a preset, and
                stays ENABLED even though selecting it does nothing: a disabled
                option that is also the selected one takes the whole control out
                of the tab order, since the roving tabindex sits on the
                selection. Clicking it is simply a no-op. */}
            <SegmentedControl
              ariaLabel="Date range preset"
              options={[
                ...DATE_PRESETS,
                ...(preset === 'custom' ? [{ value: 'custom', label: 'Custom' }] : []),
              ]}
              value={preset}
              onChange={(v) => v !== 'custom' && setPreset(v)}
            />
          </div>
        </div>

        <Input
          label="From"
          type="date"
          className="max-w-44"
          value={filters.startDate}
          max={filters.endDate || undefined}
          onChange={(e) => setFilter('startDate', e.target.value)}
        />
        <Input
          label="To"
          type="date"
          className="max-w-44"
          value={filters.endDate}
          min={filters.startDate || undefined}
          onChange={(e) => setFilter('endDate', e.target.value)}
        />

        <div className="flex-1" />

        {activeCount > 0 && (
          <Button type="button" variant="ghost" size="sm" onClick={clear}>
            <Icon name="close" size={14} /> Clear {activeCount} filter{activeCount === 1 ? '' : 's'}
          </Button>
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <Slot supported={supports(reportKey, 'yachtId')} reason={reasonFor(reportKey, 'yachtId')}>
          {({ disabled, describedBy }) => (
            <Dropdown
              label="Yacht"
              value={filters.yachtId}
              onChange={(v) => setFilter('yachtId', v)}
              options={yachtOptions}
              disabled={disabled}
              describedBy={describedBy}
              placeholder="All yachts"
            />
          )}
        </Slot>

        <Slot supported={supports(reportKey, 'bookingSource')} reason={reasonFor(reportKey, 'bookingSource')}>
          {({ disabled, describedBy }) => (
            <Dropdown
              label="Booking source"
              value={filters.bookingSource}
              onChange={(v) => setFilter('bookingSource', v)}
              options={SOURCE_OPTIONS}
              disabled={disabled}
              describedBy={describedBy}
              placeholder="Both sources"
            />
          )}
        </Slot>

        <Slot supported={supports(reportKey, 'bookingStatus')} reason={reasonFor(reportKey, 'bookingStatus')}>
          {({ disabled, describedBy }) => (
            <Dropdown
              label="Booking status"
              value={filters.bookingStatus}
              onChange={(v) => setFilter('bookingStatus', v)}
              options={BOOKING_STATUS_OPTIONS}
              disabled={disabled}
              describedBy={describedBy}
              placeholder="Any status"
            />
          )}
        </Slot>

        {/* Ledger-only axes. Shown only where they apply — carrying three dead
            controls across the other six tabs would be noise, and the notice
            below still reports them if they were set and then left behind. */}
        {isLedger && (
          <>
            <Input
              label="Category"
              placeholder="e.g. Incidental, Payout"
              value={filters.category}
              onChange={(e) => setFilter('category', e.target.value)}
            />
            <Dropdown
              label="Entry type"
              value={filters.entryType}
              onChange={(v) => setFilter('entryType', v)}
              options={ENTRY_TYPE_OPTIONS}
              placeholder="All types"
            />
            <Dropdown
              label="Entry status"
              value={filters.entryStatus}
              onChange={(v) => setFilter('entryStatus', v)}
              options={ENTRY_STATUS_OPTIONS}
              placeholder="All entries"
            />
          </>
        )}
      </div>

      {ignored.length > 0 && (
        <p className="mt-3 text-xs text-text-muted flex items-start gap-1.5">
          <Icon name="info" size={14} className="shrink-0 mt-0.5" />
          <span>
            {ignored.map((k) => FILTER_LABELS[k]).join(', ')}{' '}
            {ignored.length === 1 ? 'is' : 'are'} set but this report doesn’t accept{' '}
            {ignored.length === 1 ? 'it' : 'them'} — these figures are not narrowed by{' '}
            {ignored.length === 1 ? 'it' : 'them'}. The filter is kept for the other tabs.
          </span>
        </p>
      )}
    </div>
  )
}
