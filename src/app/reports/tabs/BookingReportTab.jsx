/**
 * The engine behind the Earnings and Booking Revenue tabs.
 *
 * `owner-earnings` and `booking-revenue` return identical payloads (plan Q59),
 * so they are one component with two framings rather than two screens that will
 * drift apart. `variant` decides which story the page tells:
 *
 *   earnings → the outcome. What did this owner take home, and how much of the
 *              revenue went to Kokomo.
 *   revenue  → the breakdown. Every charge, deduction and reimbursement, laid
 *              out so a disputed booking can be reconstructed line by line.
 *
 * Both summaries below come from the server's own `summary` block, which for
 * these two reports carries all ten money totals. Tiles that combine two of
 * those totals say so; nothing here is computed from the visible page except
 * where the hint explicitly says "on this page".
 */
import { useCallback, useMemo, useState } from 'react'
import { Card } from '../../../components/ui/Card.jsx'
import useReportFilters from '../../../hooks/useReportFilters.js'
import useReportQuery from '../../../hooks/useReportQuery.js'
import { formatMoney } from '../../../lib/money.js'
import ReportSection from '../ReportSection.jsx'
import ReportSummaryStrip from '../ReportSummaryStrip.jsx'
import ReportToolbar, { ReportPagination } from '../ReportToolbar.jsx'
import BookingRowsTable from './BookingRowsTable.jsx'
import BookingBreakdownDrawer from '../BookingBreakdownDrawer.jsx'
import useReportExport from '../useReportExport.js'

/** Raw values, not formatted money — the file is meant to be summed. */
const CSV_COLUMNS = [
  { header: 'Booking ID', value: (r) => r.bookingId },
  { header: 'Source', value: (r) => r.bookingSource },
  { header: 'Owner', value: (r) => r.ownerName },
  { header: 'Yacht', value: (r) => r.yachtName },
  { header: 'Start', value: (r) => r.startAt },
  { header: 'End', value: (r) => r.endAt },
  { header: 'Hours', value: (r) => r.hours },
  { header: 'Status', value: (r) => r.bookingStatus },
  { header: 'Contact', value: (r) => r.contact },
  { header: 'Base rate', value: (r) => r.baseRate },
  { header: 'Discount', value: (r) => r.discountAmount },
  { header: 'Net revenue', value: (r) => r.netRevenue },
  { header: 'Processing fee', value: (r) => r.processingFee },
  { header: 'Staff cost', value: (r) => r.staffCost },
  { header: 'Incidentals', value: (r) => r.incidentals },
  { header: 'Fuel gallons', value: (r) => r.fuelGallons },
  { header: 'Fuel cost (reimbursed)', value: (r) => r.fuelCost },
  { header: 'Marina commons (reimbursed)', value: (r) => r.marinaCommonsCharge },
  { header: 'Kokomo share', value: (r) => r.kokomoShare },
  { header: 'Owner gross', value: (r) => r.ownerGross },
  { header: 'Ledger total', value: (r) => r.ledgerTotal },
  { header: 'Owner net', value: (r) => r.ownerNet },
  { header: 'Requires admin flag', value: (r) => (r.requiresAdminFlag ? 'yes' : 'no') },
  { header: 'Admin message', value: (r) => r.adminMessage },
]

const sum = (...values) => {
  const present = values.filter((v) => v != null)
  return present.length === 0 ? null : present.reduce((a, b) => a + b, 0)
}

export default function BookingReportTab({ reportKey, variant, ownerName }) {
  const { filters, signature } = useReportFilters()
  const { rows, summary, unapplied, loading, error, reload, pagination } = useReportQuery(reportKey, {
    filters,
    signature,
  })
  const [openRow, setOpenRow] = useState(null)

  const exportName = variant === 'revenue' ? 'booking-revenue' : 'earnings'
  const { exporting, progress, run: runExport } = useReportExport({
    reportKey,
    filters,
    columns: CSV_COLUMNS,
    name: [ownerName, exportName].filter(Boolean).join('-'),
    noun: 'bookings',
  })

  // The server counts every booking in range; not all of them have finance.
  // The doc's own sample has 2 bookings and 1 with figures, so stating the
  // denominator matters — an average over the wrong one is off by half.
  const withFinance = rows.filter((r) => r.netRevenue || r.ownerNet || r.baseRate).length
  const paginated = pagination.totalPages > 1

  const tiles = useMemo(() => {
    if (!summary) return []
    const serverHint = 'Server total for the current filters'
    const bookingsHint = paginated
      ? `${withFinance} of ${rows.length} on this page have finance recorded`
      : `${withFinance} of ${summary.bookings} have finance recorded`

    if (variant === 'revenue') {
      return [
        { label: 'Net revenue', value: formatMoney(summary.netRevenue, { dash: true }), hint: serverHint },
        { label: 'Owner gross', value: formatMoney(summary.ownerGross, { dash: true }), hint: serverHint },
        { label: 'Kokomo share', value: formatMoney(summary.kokomoShare, { dash: true }), hint: serverHint },
        {
          label: 'Direct costs',
          value: formatMoney(sum(summary.processingFee, summary.staffCost, summary.incidentals), {
            dash: true,
          }),
          hint: 'Processing + staff + incidentals',
          tone: 'derived',
        },
        {
          label: 'Reimbursed',
          value: formatMoney(sum(summary.marinaCommonsCharge, summary.fuelCost), { dash: true }),
          hint: 'Marina + fuel, added to the payout',
          tone: 'derived',
        },
        {
          label: 'Owner net',
          value: formatMoney(summary.ownerNet, { dash: true }),
          hint: serverHint,
          tone: 'hero',
        },
      ]
    }

    return [
      {
        label: 'Owner net',
        value: formatMoney(summary.ownerNet, { dash: true }),
        hint: 'Amount owed to the owner · server total',
        tone: 'hero',
        icon: 'wallet',
      },
      { label: 'Net revenue', value: formatMoney(summary.netRevenue, { dash: true }), hint: serverHint },
      {
        label: 'Kokomo share',
        value: formatMoney(summary.kokomoShare, { dash: true }),
        hint: serverHint,
      },
      {
        label: 'Reimbursed',
        value: formatMoney(sum(summary.marinaCommonsCharge, summary.fuelCost), { dash: true }),
        hint: 'Marina + fuel, added to the payout',
        tone: 'derived',
      },
      {
        label: 'Bookings',
        value: summary.bookings ?? 0,
        hint: bookingsHint,
        tone: 'derived',
        warn: withFinance < (paginated ? rows.length : summary.bookings),
      },
    ]
  }, [summary, variant, withFinance, rows.length, paginated])

  const secondaryTiles = useMemo(() => {
    if (variant !== 'revenue' || !summary) return []
    return [
      { label: 'Processing fees', value: formatMoney(summary.processingFee, { dash: true }), tone: 'muted' },
      { label: 'Staff cost', value: formatMoney(summary.staffCost, { dash: true }), tone: 'muted' },
      { label: 'Incidentals', value: formatMoney(summary.incidentals, { dash: true }), tone: 'muted' },
      { label: 'Marina commons', value: formatMoney(summary.marinaCommonsCharge, { dash: true }), tone: 'muted' },
      { label: 'Fuel', value: formatMoney(summary.fuelCost, { dash: true }), tone: 'muted' },
      {
        label: 'Ledger total',
        value: formatMoney(summary.ledgerTotal, { dash: true }),
        tone: 'muted',
        hint: 'Direction unconfirmed',
      },
    ]
  }, [variant, summary])

  const close = useCallback(() => setOpenRow(null), [])

  return (
    <>
      <ReportSummaryStrip tiles={tiles} loading={loading} columns={variant === 'revenue' ? 6 : 5} />
      {secondaryTiles.length > 0 && !loading && (
        <ReportSummaryStrip tiles={secondaryTiles} columns={6} />
      )}

      <ReportSection
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={rows.length === 0}
        emptyTitle="No bookings in this window"
        emptyHint="Widen the date range, clear the yacht or source filter, or check that this owner’s yachts are mapped."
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
          />
          <BookingRowsTable rows={rows} variant={variant} onOpen={setOpenRow} />
          <ReportPagination pagination={pagination} noun="bookings" />
        </Card>
      </ReportSection>

      <BookingBreakdownDrawer row={openRow} onClose={close} />
    </>
  )
}
