/**
 * /reports/:ownerId/fuel — GET /admin/reports/fuel-cost.
 *
 * The one report that ships an honest denominator: its summary separates
 * `total_bookings` (2 in the API doc's sample) from `bookings_with_fuel_usage`
 * (1). That distinction is the whole page — an average $/gallon computed over
 * every booking rather than the fuelled ones is off by however many bookings
 * burned nothing.
 *
 * Fuel is a **reimbursement to the owner**, not a cost deducted from them, and
 * the page says so in as many places as it shows a fuel figure. Two earlier
 * readings of the payout formula got this backwards.
 */
import { useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Card } from '../../../components/ui/Card.jsx'
import Table from '../../../components/ui/Table.jsx'
import Badge, { STATUS_VARIANT } from '../../../components/ui/Badge.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import useReportFilters from '../../../hooks/useReportFilters.js'
import useReportQuery from '../../../hooks/useReportQuery.js'
import { formatDate } from '../../../lib/format.js'
import { formatMoney } from '../../../lib/money.js'
import ReportSection from '../ReportSection.jsx'
import ReportSummaryStrip from '../ReportSummaryStrip.jsx'
import ReportToolbar, { ReportPagination } from '../ReportToolbar.jsx'
import useReportExport from '../useReportExport.js'

const CSV_COLUMNS = [
  { header: 'Booking ID', value: (r) => r.bookingId },
  { header: 'Source', value: (r) => r.bookingSource },
  { header: 'Yacht', value: (r) => r.yachtName },
  { header: 'Owner', value: (r) => r.ownerName },
  { header: 'Start', value: (r) => r.startAt },
  { header: 'Status', value: (r) => r.bookingStatus },
  { header: 'Gallons', value: (r) => r.fuelGallons },
  { header: 'Fuel cost (reimbursed)', value: (r) => r.fuelCost },
]

const gallons = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function FuelCostTab() {
  const { owner } = useOutletContext()
  const { filters, signature } = useReportFilters()
  const { rows, summary, unapplied, loading, error, reload, pagination } = useReportQuery('fuelCost', {
    filters,
    signature,
  })
  const [hideZero, setHideZero] = useState(false)

  const { exporting, progress, run: runExport } = useReportExport({
    reportKey: 'fuelCost',
    filters,
    columns: CSV_COLUMNS,
    name: [owner?.name, 'fuel'].filter(Boolean).join('-'),
    noun: 'bookings',
  })

  const fuelled = rows.filter((r) => (r.fuelGallons ?? 0) > 0 || (r.fuelCost ?? 0) > 0)
  const visible = hideZero ? fuelled : rows

  const tiles = useMemo(() => {
    if (!summary) return []
    // Derived from two server totals over the same set — safe, and labelled.
    const perGallon =
      summary.gallons && summary.gallons !== 0 ? summary.fuelCost / summary.gallons : null

    return [
      {
        label: 'Total gallons',
        value: summary.gallons == null ? '—' : gallons.format(summary.gallons),
        hint: 'Server total for the current filters',
        icon: 'spark',
      },
      {
        label: 'Fuel reimbursed',
        value: formatMoney(summary.fuelCost, { dash: true }),
        hint: 'Added to the owner’s payout, not deducted',
        tone: 'hero',
      },
      {
        label: 'Bookings with fuel',
        value: `${summary.bookingsWithFuelUsage} of ${summary.bookings}`,
        hint:
          summary.bookings > summary.bookingsWithFuelUsage
            ? `${summary.bookings - summary.bookingsWithFuelUsage} booking${
                summary.bookings - summary.bookingsWithFuelUsage === 1 ? '' : 's'
              } burned no fuel`
            : 'Every booking used fuel',
        tone: 'derived',
      },
      {
        label: 'Average $/gallon',
        value: perGallon == null ? '—' : formatMoney(perGallon),
        hint: 'Derived: total cost ÷ total gallons',
        tone: 'derived',
      },
    ]
  }, [summary])

  return (
    <>
      <ReportSummaryStrip tiles={tiles} loading={loading} columns={4} />

      <ReportSection
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={rows.length === 0}
        emptyTitle="No bookings in this window"
        emptyHint="Fuel is recorded per booking, so an empty booking list means there is no fuel to report."
        unapplied={unapplied}
      >
        <Card className="!p-0">
          <ReportToolbar
            pagination={pagination}
            noun="bookings"
            loading={loading}
            onRefresh={reload}
            onExport={runExport}
            exporting={exporting}
            exportProgress={progress}
          >
            <label className="inline-flex items-center gap-2 text-xs text-text-slate cursor-pointer whitespace-nowrap mr-1">
              <input
                type="checkbox"
                checked={hideZero}
                onChange={(e) => setHideZero(e.target.checked)}
                className="h-4 w-4 rounded border-divider-blue text-navy focus:outline-none focus-visible:ring-2 focus-visible:ring-border-blue/50"
              />
              Hide zero-fuel
            </label>
          </ReportToolbar>

          {visible.length === 0 ? (
            <div className="py-12 text-center text-sm text-text-muted">
              No booking on this page used fuel.{' '}
              <button
                type="button"
                onClick={() => setHideZero(false)}
                className="text-link hover:underline"
              >
                Show all {rows.length}
              </button>
            </div>
          ) : (
            <>
              <div className="hidden lg:block">
                <Table
                  caption="Fuel usage by booking"
                  rows={visible}
                  columns={[
                    {
                      key: 'bookingId',
                      header: 'Booking',
                      render: (r) => (
                        <span className="flex items-center gap-1.5">
                          <Link
                            to={`/bookings/${r.bookingSource || 'KYC'}/${r.bookingId}`}
                            className="font-mono text-xs text-link hover:underline"
                          >
                            {r.bookingId}
                          </Link>
                          <Badge variant={STATUS_VARIANT[r.bookingSource] || 'default'}>
                            {r.bookingSource}
                          </Badge>
                        </span>
                      ),
                    },
                    {
                      key: 'yachtName',
                      header: 'Yacht',
                      render: (r) =>
                        r.yachtId ? (
                          <Link to={`/yachts/${r.yachtId}`} className="text-navy hover:underline font-medium">
                            {r.yachtName}
                          </Link>
                        ) : (
                          <span className="font-medium text-navy">{r.yachtName}</span>
                        ),
                    },
                    { key: 'startAt', header: 'Start', render: (r) => formatDate(r.startAt) },
                    {
                      key: 'bookingStatus',
                      header: 'Status',
                      render: (r) => (
                        <Badge variant={STATUS_VARIANT[(r.bookingStatus || '').toUpperCase()] || 'default'}>
                          {r.bookingStatus || '—'}
                        </Badge>
                      ),
                    },
                    {
                      key: 'fuelGallons',
                      header: 'Gallons',
                      render: (r) => (
                        <span
                          className={`tabular-nums ${
                            (r.fuelGallons ?? 0) > 0 ? 'text-text-slate' : 'text-text-placeholder'
                          }`}
                        >
                          {r.fuelGallons == null ? '—' : gallons.format(r.fuelGallons)}
                        </span>
                      ),
                    },
                    {
                      key: 'fuelCost',
                      header: 'Reimbursed',
                      render: (r) => (
                        <span
                          className={`tabular-nums font-semibold ${
                            (r.fuelCost ?? 0) > 0 ? 'text-status-available' : 'text-text-placeholder'
                          }`}
                        >
                          {formatMoney(r.fuelCost, { dash: true })}
                        </span>
                      ),
                    },
                  ]}
                />
              </div>

              <ul className="lg:hidden divide-y divide-divider-blue/40">
                {visible.map((r) => (
                  <li
                    key={r.id}
                    className={`px-4 py-3.5 ${(r.fuelGallons ?? 0) > 0 ? '' : 'opacity-60'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs text-link">{r.bookingId}</span>
                          <Badge variant={STATUS_VARIANT[r.bookingSource] || 'default'}>
                            {r.bookingSource}
                          </Badge>
                        </div>
                        <div className="font-semibold text-navy truncate">{r.yachtName}</div>
                        <div className="text-xs text-text-muted">{formatDate(r.startAt)}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-bold text-status-available tabular-nums">
                          {formatMoney(r.fuelCost, { dash: true })}
                        </div>
                        <div className="text-xs text-text-muted tabular-nums">
                          {r.fuelGallons == null ? '—' : `${gallons.format(r.fuelGallons)} gal`}
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}

          <ReportPagination pagination={pagination} noun="bookings" />
        </Card>

        <p className="mt-3 text-xs text-text-muted flex items-start gap-1.5">
          <Icon name="info" size={14} className="shrink-0 mt-0.5" />
          <span>
            The price per gallon these costs are calculated from is set in{' '}
            <Link to="/finance/fuel" className="text-link hover:underline">
              Finance → Fuel Pricing
            </Link>
            . Changing it only affects bookings recomputed afterwards.
          </span>
        </p>
      </ReportSection>
    </>
  )
}
