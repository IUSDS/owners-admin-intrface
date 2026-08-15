/**
 * /reports/:ownerId/sources — GET /admin/reports/kc-vs-kyc.
 *
 * KC is the charter side of the business, KYC the membership/points side. The
 * question this answers is "the same yachts, two markets — which one is working
 * for this owner?"
 *
 * Three shapes have to be handled, because the endpoint returns one row per
 * source that actually has bookings (plan Q66) rather than a fixed pair:
 *   - both sources present → side-by-side cards + a signed delta
 *   - one source present   → that card, plus an explicit "no KC bookings in this
 *                            window" panel rather than a silent single card
 *   - neither              → the empty state
 *
 * Like yacht-performance, the `summary` block carries no money — only
 * `total_bookings` and `sources_compared` — so the money tiles are summed from
 * the rows and labelled as such.
 */
import { useMemo } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Card, CardHeader } from '../../../components/ui/Card.jsx'
import Table from '../../../components/ui/Table.jsx'
import Badge, { STATUS_VARIANT } from '../../../components/ui/Badge.jsx'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import useReportFilters from '../../../hooks/useReportFilters.js'
import useReportQuery from '../../../hooks/useReportQuery.js'
import { formatMoney } from '../../../lib/money.js'
import ReportSection from '../ReportSection.jsx'
import ReportSummaryStrip from '../ReportSummaryStrip.jsx'
import ReportToolbar from '../ReportToolbar.jsx'
import useReportExport from '../useReportExport.js'

const SOURCE_META = {
  KYC: { label: 'KYC', blurb: 'Membership & points', icon: 'users' },
  KC: { label: 'KC', blurb: 'Charter', icon: 'anchor' },
}

const CSV_COLUMNS = [
  { header: 'Source', value: (r) => r.bookingSource },
  { header: 'Bookings', value: (r) => r.totalBookings },
  { header: 'Net revenue', value: (r) => r.totalNetRevenue },
  { header: 'Owner earnings', value: (r) => r.totalOwnerEarnings },
  { header: 'Kokomo share', value: (r) => r.totalKokomoShare },
  { header: 'Fuel cost', value: (r) => r.totalFuelCost },
  { header: 'Average booking value', value: (r) => r.averageBookingValue },
]

const METRICS = [
  { key: 'totalNetRevenue', label: 'Net revenue', money: true },
  { key: 'totalOwnerEarnings', label: 'Owner earnings', money: true },
  { key: 'averageBookingValue', label: 'Avg booking value', money: true },
  { key: 'totalKokomoShare', label: 'Kokomo share', money: true },
  { key: 'totalFuelCost', label: 'Fuel reimbursed', money: true },
  { key: 'totalBookings', label: 'Bookings', money: false },
]

const fmt = (value, money) => (money ? formatMoney(value, { dash: true }) : (value ?? 0))

function SourceCard({ row, onFocus, focused }) {
  const meta = SOURCE_META[row.bookingSource] ?? { label: row.bookingSource, blurb: '' }
  return (
    <Card>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant={STATUS_VARIANT[row.bookingSource] || 'default'}>{meta.label}</Badge>
            <span className="text-xs text-text-muted">{meta.blurb}</span>
          </div>
          <div className="mt-2 text-3xl font-bold text-navy tabular-nums">
            {formatMoney(row.totalOwnerEarnings, { dash: true })}
          </div>
          <div className="text-xs text-text-muted">Owner earnings</div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onFocus(row.bookingSource)}
          disabled={focused}
        >
          {focused ? 'Filtered' : 'Focus'} <Icon name="filter" size={13} />
        </Button>
      </div>

      <dl className="grid grid-cols-2 gap-x-4">
        {METRICS.filter((m) => m.key !== 'totalOwnerEarnings').map((m) => (
          <div key={m.key} className="py-1.5 border-b border-divider-blue/40 last:border-b-0">
            <dt className="text-[11px] uppercase tracking-wide text-text-muted">{m.label}</dt>
            <dd className="text-sm font-medium text-text-slate tabular-nums">
              {fmt(row[m.key], m.money)}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

/** "KYC leads by +$1,819.00" — with the guard that makes a % safe to print. */
function DeltaRow({ metric, a, b }) {
  const av = a?.[metric.key] ?? 0
  const bv = b?.[metric.key] ?? 0
  const delta = av - bv
  // A percentage against zero is undefined, and the doc's own sample has a
  // zero-revenue source, so this case is the normal one rather than the edge.
  const pct = bv === 0 ? null : (delta / Math.abs(bv)) * 100
  const leader = delta === 0 ? null : delta > 0 ? a.bookingSource : b.bookingSource

  return (
    <div className="flex items-baseline justify-between gap-3 py-2 border-b border-divider-blue/40 last:border-b-0">
      <span className="text-sm text-text-slate">{metric.label}</span>
      <span className="text-sm tabular-nums text-right">
        {leader ? (
          <>
            <span className="font-semibold text-navy">{leader}</span>{' '}
            <span className="text-text-slate">
              by {metric.money ? formatMoney(Math.abs(delta)) : Math.abs(delta)}
            </span>
            {pct != null && (
              <span className="text-text-muted"> ({pct > 0 ? '+' : '−'}{Math.abs(pct).toFixed(0)}%)</span>
            )}
          </>
        ) : (
          <span className="text-text-muted">Level</span>
        )}
      </span>
    </div>
  )
}

export default function SourceComparisonTab() {
  const { owner } = useOutletContext()
  const { filters, signature, setFilter } = useReportFilters()
  const { rows, summary, unapplied, loading, error, reload, pagination } = useReportQuery('kcVsKyc', {
    filters,
    signature,
  })

  const { exporting, progress, run: runExport } = useReportExport({
    reportKey: 'kcVsKyc',
    filters,
    columns: CSV_COLUMNS,
    name: [owner?.name, 'kc-vs-kyc'].filter(Boolean).join('-'),
    noun: 'sources',
  })

  // KYC first, then KC, then anything unexpected — a stable order matters when
  // the delta line says "KYC leads": the reader shouldn't have to re-check which
  // card is which between page loads.
  const ordered = useMemo(() => {
    const rank = (s) => (s === 'KYC' ? 0 : s === 'KC' ? 1 : 2)
    return [...rows].sort((a, b) => rank(a.bookingSource) - rank(b.bookingSource))
  }, [rows])

  const missing = ['KYC', 'KC'].filter((s) => !rows.some((r) => r.bookingSource === s))

  const tiles = useMemo(
    () => [
      {
        label: 'Sources compared',
        value: summary?.sourcesCompared ?? rows.length,
        hint: 'Server count for the current filters',
      },
      {
        label: 'Bookings',
        value: summary?.bookings ?? 0,
        hint: 'Server count for the current filters',
      },
      {
        label: 'Net revenue',
        value: formatMoney(
          rows.reduce((t, r) => t + (r.totalNetRevenue ?? 0), 0),
          { dash: true }
        ),
        hint: 'Summed across the sources below',
        tone: 'derived',
      },
      {
        label: 'Owner earnings',
        value: formatMoney(
          rows.reduce((t, r) => t + (r.totalOwnerEarnings ?? 0), 0),
          { dash: true }
        ),
        hint: 'Summed across the sources below',
        tone: 'derived',
      },
    ],
    [summary, rows]
  )

  return (
    <>
      <ReportSummaryStrip tiles={tiles} loading={loading} columns={4} />

      <ReportSection
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={rows.length === 0}
        emptyTitle="No bookings on either platform"
        emptyHint="This owner has no KC or KYC bookings in the selected window."
        unapplied={unapplied}
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
          {ordered.map((row) => (
            <SourceCard
              key={row.id}
              row={row}
              focused={filters.bookingSource === row.bookingSource}
              onFocus={(source) => setFilter('bookingSource', source)}
            />
          ))}

          {missing.map((source) => (
            <Card key={source} className="border-dashed">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="muted">{source}</Badge>
                <span className="text-xs text-text-muted">
                  {SOURCE_META[source]?.blurb}
                </span>
              </div>
              <p className="text-sm text-text-muted">
                No {source} bookings for this owner in the selected window, so there is nothing to
                compare against. This is an absence of data, not a zero.
              </p>
            </Card>
          ))}
        </div>

        {ordered.length === 2 && (
          <Card className="mb-4">
            <CardHeader
              title={`${ordered[0].bookingSource} vs ${ordered[1].bookingSource}`}
              subtitle="Positive means the first source leads."
            />
            {METRICS.map((m) => (
              <DeltaRow key={m.key} metric={m} a={ordered[0]} b={ordered[1]} />
            ))}
          </Card>
        )}

        <Card className="!p-0">
          <ReportToolbar
            pagination={pagination}
            noun="sources"
            loading={loading}
            onRefresh={reload}
            onExport={runExport}
            exporting={exporting}
            exportProgress={progress}
          />
          <Table
            caption="KC vs KYC"
            rows={ordered}
            columns={[
              {
                key: 'bookingSource',
                header: 'Source',
                render: (r) => (
                  <Badge variant={STATUS_VARIANT[r.bookingSource] || 'default'}>{r.bookingSource}</Badge>
                ),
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
                key: 'averageBookingValue',
                header: 'Avg booking',
                render: (r) => (
                  <span className="tabular-nums text-text-muted">
                    {formatMoney(r.averageBookingValue, { dash: true })}
                  </span>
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
                key: 'totalOwnerEarnings',
                header: 'Owner earnings',
                render: (r) => (
                  <span className="tabular-nums font-semibold text-navy">
                    {formatMoney(r.totalOwnerEarnings, { dash: true })}
                  </span>
                ),
              },
            ]}
          />
        </Card>
      </ReportSection>
    </>
  )
}
