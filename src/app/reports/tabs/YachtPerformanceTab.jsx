/**
 * /reports/:ownerId/yachts — GET /admin/reports/yacht-performance.
 *
 * Two things about this endpoint shape the page:
 *
 * 1. **Its `summary` carries no money at all** — only `total_yachts` and
 *    `total_bookings`. So every money tile here is summed from the rows on the
 *    loaded page and says so. Presenting a client-side sum as if the server had
 *    sent it is how a report starts lying.
 *
 * 2. **`total_expenses` is "0" for a yacht carrying $1,101.90 of costs** in the
 *    API doc's own sample (181.90 processing + 500 staff + 20 incidentals + 400
 *    fuel). Whatever it aggregates, it is not the cost of running the yacht, so
 *    it is never placed beside revenue under the heading "Expenses" — that reads
 *    as "this yacht cost nothing". It keeps its raw name and an explanation
 *    until the backend says what it is (plan Q61).
 */
import { useMemo, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Card, CardHeader } from '../../../components/ui/Card.jsx'
import Table from '../../../components/ui/Table.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import SegmentedControl from '../../../components/ui/SegmentedControl.jsx'
import useReportFilters from '../../../hooks/useReportFilters.js'
import useReportQuery from '../../../hooks/useReportQuery.js'
import { formatMoney } from '../../../lib/money.js'
import ReportSection from '../ReportSection.jsx'
import ReportSummaryStrip from '../ReportSummaryStrip.jsx'
import ReportToolbar, { ReportPagination } from '../ReportToolbar.jsx'
import BarList from '../BarList.jsx'
import useReportExport from '../useReportExport.js'

const METRICS = [
  { value: 'totalOwnerEarnings', label: 'Owner earnings', money: true },
  { value: 'totalNetRevenue', label: 'Net revenue', money: true },
  { value: 'totalBookings', label: 'Bookings', money: false },
  { value: 'totalFuelCost', label: 'Fuel', money: true },
]

const CSV_COLUMNS = [
  { header: 'Yacht ID', value: (r) => r.yachtId },
  { header: 'Yacht', value: (r) => r.yachtName },
  { header: 'Owner', value: (r) => r.ownerName },
  { header: 'Bookings', value: (r) => r.totalBookings },
  { header: 'Net revenue', value: (r) => r.totalNetRevenue },
  { header: 'Owner earnings', value: (r) => r.totalOwnerEarnings },
  { header: 'Kokomo share', value: (r) => r.totalKokomoShare },
  { header: 'Fuel cost', value: (r) => r.totalFuelCost },
  { header: 'total_expenses (raw)', value: (r) => r.totalExpenses },
  { header: 'Avg net revenue per booking', value: (r) => r.averageNetRevenuePerBooking },
]

const sumBy = (rows, key) =>
  rows.length === 0 ? null : rows.reduce((total, r) => total + (r[key] ?? 0), 0)

export default function YachtPerformanceTab() {
  const { owner } = useOutletContext()
  const { filters, signature, setFilter } = useReportFilters()
  const { rows, summary, unapplied, loading, error, reload, pagination } = useReportQuery(
    'yachtPerformance',
    { filters, signature }
  )
  const [metricKey, setMetricKey] = useState('totalOwnerEarnings')
  const metric = METRICS.find((m) => m.value === metricKey) ?? METRICS[0]

  const { exporting, progress, run: runExport } = useReportExport({
    reportKey: 'yachtPerformance',
    filters,
    columns: CSV_COLUMNS,
    name: [owner?.name, 'yacht-performance'].filter(Boolean).join('-'),
    noun: 'yachts',
  })

  const scope =
    pagination.totalPages > 1
      ? `Summed from the ${rows.length} yachts on this page`
      : `Summed from all ${rows.length} yacht${rows.length === 1 ? '' : 's'}`

  const tiles = useMemo(
    () => [
      {
        label: 'Yachts',
        value: summary?.yachts ?? rows.length,
        hint: 'Server count for the current filters',
      },
      {
        label: 'Bookings',
        value: summary?.bookings ?? 0,
        hint: 'Server count for the current filters',
      },
      {
        label: 'Net revenue',
        value: formatMoney(sumBy(rows, 'totalNetRevenue'), { dash: true }),
        hint: scope,
        tone: 'derived',
      },
      {
        label: 'Owner earnings',
        value: formatMoney(sumBy(rows, 'totalOwnerEarnings'), { dash: true }),
        hint: scope,
        tone: 'derived',
      },
      {
        label: 'Fuel reimbursed',
        value: formatMoney(sumBy(rows, 'totalFuelCost'), { dash: true }),
        hint: scope,
        tone: 'derived',
      },
    ],
    [summary, rows, scope]
  )

  const barItems = useMemo(
    () =>
      [...rows]
        .map((r) => ({ ...r, label: r.yachtName }))
        .sort((a, b) => (b[metricKey] ?? 0) - (a[metricKey] ?? 0)),
    [rows, metricKey]
  )

  return (
    <>
      <ReportSummaryStrip tiles={tiles} loading={loading} columns={5} />

      <ReportSection
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={rows.length === 0}
        emptyTitle="No yacht activity in this window"
        emptyHint="This owner has no bookings in the selected period, or their yachts aren’t mapped yet."
        unapplied={unapplied}
      >
        <Card className="mb-4">
          <CardHeader
            title="Ranked by"
            subtitle="Bars are scaled against the largest value on this page."
            action={
              <SegmentedControl
                ariaLabel="Ranking metric"
                options={METRICS.map(({ value, label }) => ({ value, label }))}
                value={metricKey}
                onChange={setMetricKey}
              />
            }
          />
          <BarList
            items={barItems}
            metric={(y) => y[metricKey]}
            format={(y) => (metric.money ? formatMoney(y[metricKey], { dash: true }) : y[metricKey] ?? 0)}
            subLabel={(y) => `${y.totalBookings} booking${y.totalBookings === 1 ? '' : 's'}`}
            linkTo={(y) => (y.yachtId ? `/yachts/${y.yachtId}` : undefined)}
          />
        </Card>

        <Card className="!p-0">
          <ReportToolbar
            pagination={pagination}
            noun="yachts"
            loading={loading}
            onRefresh={reload}
            onExport={runExport}
            exporting={exporting}
            exportProgress={progress}
          />

          <div className="hidden lg:block">
            <Table
              caption="Yacht performance"
              rows={rows}
              columns={[
                {
                  key: 'yachtName',
                  header: 'Yacht',
                  render: (y) =>
                    y.yachtId ? (
                      <Link to={`/yachts/${y.yachtId}`} className="font-semibold text-navy hover:underline">
                        {y.yachtName}
                      </Link>
                    ) : (
                      <span className="font-semibold text-navy">{y.yachtName}</span>
                    ),
                },
                {
                  key: 'totalBookings',
                  header: 'Bookings',
                  render: (y) => <span className="tabular-nums">{y.totalBookings}</span>,
                },
                {
                  key: 'totalNetRevenue',
                  header: 'Net revenue',
                  render: (y) => (
                    <span className="tabular-nums">{formatMoney(y.totalNetRevenue, { dash: true })}</span>
                  ),
                },
                {
                  key: 'averageNetRevenuePerBooking',
                  header: 'Avg / booking',
                  render: (y) => (
                    <span className="tabular-nums text-text-muted">
                      {formatMoney(y.averageNetRevenuePerBooking, { dash: true })}
                    </span>
                  ),
                },
                {
                  key: 'totalKokomoShare',
                  header: 'Kokomo share',
                  render: (y) => (
                    <span className="tabular-nums">{formatMoney(y.totalKokomoShare, { dash: true })}</span>
                  ),
                },
                {
                  key: 'totalFuelCost',
                  header: 'Fuel',
                  render: (y) => (
                    <span className="tabular-nums text-status-available">
                      {formatMoney(y.totalFuelCost, { dash: true })}
                    </span>
                  ),
                },
                {
                  key: 'totalOwnerEarnings',
                  header: 'Owner earnings',
                  render: (y) => (
                    <span className="tabular-nums font-semibold text-navy">
                      {formatMoney(y.totalOwnerEarnings, { dash: true })}
                    </span>
                  ),
                },
                {
                  // Deliberately labelled with the raw field name — see the file
                  // header and plan Q61. It is not "expenses" in any usable sense.
                  key: 'totalExpenses',
                  header: 'total_expenses',
                  render: (y) => (
                    <span
                      className="tabular-nums text-text-muted inline-flex items-center gap-1"
                      title="The backend's raw total_expenses field. It reads 0 for yachts that demonstrably carry processing, staff, incidental and fuel costs, so it is shown unlabelled until the backend confirms what it aggregates (plan Q61)."
                    >
                      {formatMoney(y.totalExpenses, { dash: true })}
                      <Icon name="info" size={12} />
                    </span>
                  ),
                },
                {
                  key: 'focus',
                  header: '',
                  render: (y) => (
                    <button
                      type="button"
                      onClick={() => setFilter('yachtId', y.yachtId)}
                      disabled={!y.yachtId || filters.yachtId === y.yachtId}
                      className="inline-flex items-center gap-1 text-link text-xs font-medium whitespace-nowrap disabled:text-text-placeholder disabled:cursor-default"
                    >
                      {filters.yachtId === y.yachtId ? 'Filtered' : 'Focus all reports'}
                      {filters.yachtId !== y.yachtId && <Icon name="filter" size={13} />}
                    </button>
                  ),
                },
              ]}
            />
          </div>

          <ul className="lg:hidden divide-y divide-divider-blue/40">
            {rows.map((y) => (
              <li key={y.id} className="px-4 py-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    {y.yachtId ? (
                      <Link to={`/yachts/${y.yachtId}`} className="font-semibold text-navy hover:underline">
                        {y.yachtName}
                      </Link>
                    ) : (
                      <span className="font-semibold text-navy">{y.yachtName}</span>
                    )}
                    <div className="text-xs text-text-muted">
                      {y.totalBookings} booking{y.totalBookings === 1 ? '' : 's'} · net{' '}
                      {formatMoney(y.totalNetRevenue, { dash: true })}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] uppercase tracking-wide text-text-muted">Owner</div>
                    <div className="font-bold text-navy tabular-nums">
                      {formatMoney(y.totalOwnerEarnings, { dash: true })}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFilter('yachtId', y.yachtId)}
                  disabled={!y.yachtId || filters.yachtId === y.yachtId}
                  className="mt-2 inline-flex items-center gap-1 text-link text-xs font-medium disabled:text-text-placeholder"
                >
                  {filters.yachtId === y.yachtId ? 'Filtered' : 'Focus all reports'}
                </button>
              </li>
            ))}
          </ul>

          <ReportPagination pagination={pagination} noun="yachts" />
        </Card>
      </ReportSection>
    </>
  )
}
