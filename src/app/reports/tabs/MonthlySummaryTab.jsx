/**
 * /reports/:ownerId/monthly — GET /admin/reports/monthly-summary.
 *
 * The aggregate view, and the drill-down that makes it useful: clicking a month
 * sets the shared date filter to that month and lands on Earnings, so "which
 * month was that spike?" becomes "here are the bookings in it" in one click.
 *
 * Like yacht-performance and kc-vs-kyc, the `summary` block here carries only
 * counts (`total_months`, `total_bookings`) — no money — so the money tiles are
 * summed from the rows and labelled as summed.
 *
 * Rows arrive in the server's order (descending in the API doc's sample) and are
 * sorted ascending for the chart, because a trend that runs right-to-left reads
 * as a decline when it is a rise.
 */
import { useMemo, useState } from 'react'
import { useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom'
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
import MonthlyTrend from '../MonthlyTrend.jsx'
import { monthRange, sortMonths, suspectReason } from '../months.js'
import useReportExport from '../useReportExport.js'

const METRICS = [
  { value: 'totalNetRevenue', label: 'Net revenue', money: true },
  { value: 'totalOwnerEarnings', label: 'Owner earnings', money: true },
  { value: 'totalKokomoShare', label: 'Kokomo share', money: true },
  { value: 'totalFuelCost', label: 'Fuel', money: true },
  { value: 'totalBookings', label: 'Bookings', money: false },
]

const CSV_COLUMNS = [
  { header: 'Month', value: (r) => r.month },
  { header: 'Bookings', value: (r) => r.totalBookings },
  { header: 'Net revenue', value: (r) => r.totalNetRevenue },
  { header: 'Owner earnings', value: (r) => r.totalOwnerEarnings },
  { header: 'Kokomo share', value: (r) => r.totalKokomoShare },
  { header: 'Fuel cost', value: (r) => r.totalFuelCost },
  { header: 'total_expenses (raw)', value: (r) => r.totalExpenses },
]

export default function MonthlySummaryTab() {
  const { owner } = useOutletContext()
  const { ownerId } = useParams()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { filters, signature } = useReportFilters()
  const { rows, summary, unapplied, loading, error, reload, pagination } = useReportQuery(
    'monthlySummary',
    { filters, signature }
  )
  const [metricKey, setMetricKey] = useState('totalOwnerEarnings')
  const metric = METRICS.find((m) => m.value === metricKey) ?? METRICS[0]

  const { exporting, progress, run: runExport } = useReportExport({
    reportKey: 'monthlySummary',
    filters,
    columns: CSV_COLUMNS,
    name: [owner?.name, 'monthly'].filter(Boolean).join('-'),
    noun: 'months',
  })

  const ascending = useMemo(() => sortMonths(rows), [rows])
  const range = { startDate: filters.startDate, endDate: filters.endDate }

  const scope =
    pagination.totalPages > 1
      ? `Summed from the ${rows.length} months on this page`
      : `Summed from all ${rows.length} month${rows.length === 1 ? '' : 's'}`

  const format = (value) => (metric.money ? formatMoney(value, { dash: true }) : String(value ?? 0))

  /** Drill down: this month becomes the shared date filter, on the Earnings tab. */
  function openMonth(row) {
    const r = monthRange(row.month)
    if (!r) return
    const next = new URLSearchParams(params)
    next.set('start', r.startDate)
    next.set('end', r.endDate)
    navigate(`/reports/${ownerId}/earnings?${next.toString()}`)
  }

  const tiles = useMemo(
    () => [
      { label: 'Months', value: summary?.months ?? rows.length, hint: 'Server count' },
      { label: 'Bookings', value: summary?.bookings ?? 0, hint: 'Server count' },
      {
        label: 'Net revenue',
        value: formatMoney(
          rows.reduce((t, r) => t + (r.totalNetRevenue ?? 0), 0),
          { dash: true }
        ),
        hint: scope,
        tone: 'derived',
      },
      {
        label: 'Owner earnings',
        value: formatMoney(
          rows.reduce((t, r) => t + (r.totalOwnerEarnings ?? 0), 0),
          { dash: true }
        ),
        hint: scope,
        tone: 'derived',
      },
      {
        label: 'Best month',
        value:
          ascending.length === 0
            ? '—'
            : ascending.reduce((best, r) =>
                (r.totalOwnerEarnings ?? 0) > (best.totalOwnerEarnings ?? 0) ? r : best
              ).month,
        hint: 'Highest owner earnings on this page',
        tone: 'derived',
      },
    ],
    [summary, rows, ascending, scope]
  )

  return (
    <>
      <ReportSummaryStrip tiles={tiles} loading={loading} columns={5} />

      <ReportSection
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={rows.length === 0}
        emptyTitle="No months to summarise"
        emptyHint="There are no bookings in the selected window, so there is nothing to group by month."
        unapplied={unapplied}
      >
        <Card className="mb-4">
          <CardHeader
            title="Trend"
            subtitle="Click a column to open that month’s bookings."
            action={
              <SegmentedControl
                ariaLabel="Trend metric"
                options={METRICS.map(({ value, label }) => ({ value, label }))}
                value={metricKey}
                onChange={setMetricKey}
              />
            }
          />
          <MonthlyTrend
            months={ascending}
            metricKey={metricKey}
            metricLabel={metric.label}
            format={format}
            range={range}
            onSelect={openMonth}
          />
        </Card>

        <Card className="!p-0">
          <ReportToolbar
            pagination={pagination}
            noun="months"
            loading={loading}
            onRefresh={reload}
            onExport={runExport}
            exporting={exporting}
            exportProgress={progress}
          />
          <Table
            caption="Monthly summary"
            rows={ascending}
            onRowClick={openMonth}
            columns={[
              {
                key: 'month',
                header: 'Month',
                render: (r) => {
                  const reason = suspectReason(r.month, range)
                  return (
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <span className="font-semibold text-navy tabular-nums">{r.month}</span>
                      {reason && (
                        <Icon
                          name="warning"
                          size={13}
                          className="text-status-trip"
                          // The chart footnotes this too; the icon is the in-table echo.
                          aria-label={reason}
                        />
                      )}
                    </span>
                  )
                },
              },
              {
                key: 'totalBookings',
                header: 'Bookings',
                render: (r) => <span className="tabular-nums">{r.totalBookings}</span>,
              },
              {
                key: 'totalNetRevenue',
                header: 'Net revenue',
                render: (r) => (
                  <span className="tabular-nums">{formatMoney(r.totalNetRevenue, { dash: true })}</span>
                ),
              },
              {
                key: 'totalKokomoShare',
                header: 'Kokomo share',
                render: (r) => (
                  <span className="tabular-nums">{formatMoney(r.totalKokomoShare, { dash: true })}</span>
                ),
              },
              {
                key: 'totalFuelCost',
                header: 'Fuel',
                render: (r) => (
                  <span className="tabular-nums text-status-available">
                    {formatMoney(r.totalFuelCost, { dash: true })}
                  </span>
                ),
              },
              {
                key: 'totalExpenses',
                header: 'total_expenses',
                render: (r) => (
                  <span
                    className="tabular-nums text-text-muted"
                    title="The backend's raw total_expenses field, shown under its own name until the backend confirms what it aggregates (plan Q61)."
                  >
                    {formatMoney(r.totalExpenses, { dash: true })}
                  </span>
                ),
              },
              {
                key: 'totalOwnerEarnings',
                header: 'Owner earnings',
                render: (r) => (
                  <span className="tabular-nums font-semibold text-navy">
                    {formatMoney(r.totalOwnerEarnings, { dash: true })}
                  </span>
                ),
              },
              {
                key: 'go',
                header: '',
                render: () => (
                  <span className="inline-flex items-center gap-1 text-link text-xs font-medium whitespace-nowrap">
                    Bookings <Icon name="arrowRight" size={14} />
                  </span>
                ),
              },
            ]}
          />
          <ReportPagination pagination={pagination} noun="months" />
        </Card>
      </ReportSection>
    </>
  )
}
