/**
 * The booking table behind BOTH `owner-earnings` and `booking-revenue`.
 *
 * Those two endpoints return field-for-field identical rows (plan Q59) — same
 * 26 keys, same values in the API doc's own samples — so building two tables
 * would be building the same table twice and letting them drift.
 *
 * What differs is emphasis, which is what `variant` selects:
 *   - `earnings`  — the outcome. Net revenue → owner net, costs collapsed.
 *   - `revenue`   — the breakdown. Every cost column exposed.
 *
 * Both variants open the same drawer, because "what did this booking actually
 * pay out, and why" is one question regardless of which tab asked it.
 */
import { Link } from 'react-router-dom'
import Table from '../../../components/ui/Table.jsx'
import Badge, { STATUS_VARIANT } from '../../../components/ui/Badge.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import { formatDate } from '../../../lib/format.js'
import { formatMoney } from '../../../lib/money.js'
import DataQualityChip from '../DataQualityChip.jsx'

/** Right-aligned money that stays legible when a column of them is scanned. */
function Money({ value, bold = false, tone }) {
  const empty = value == null || value === 0
  return (
    <span
      className={[
        'tabular-nums whitespace-nowrap',
        bold ? 'font-semibold text-navy' : '',
        empty ? 'text-text-placeholder' : tone === 'credit' ? 'text-status-available' : '',
      ].join(' ')}
    >
      {formatMoney(value, { dash: true })}
    </span>
  )
}

function BookingCell({ row }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5">
        <Link
          to={`/bookings/${row.bookingSource || 'KYC'}/${row.bookingId}`}
          onClick={(e) => e.stopPropagation()}
          className="font-mono text-xs text-link hover:underline truncate"
        >
          {row.bookingId}
        </Link>
        <Badge variant={STATUS_VARIANT[row.bookingSource] || 'default'}>{row.bookingSource}</Badge>
      </div>
      <div className="mt-1">
        <DataQualityChip row={row} />
      </div>
    </div>
  )
}

function YachtCell({ row }) {
  return (
    <div className="min-w-0">
      {row.yachtId ? (
        <Link
          to={`/yachts/${row.yachtId}`}
          onClick={(e) => e.stopPropagation()}
          className="text-navy hover:underline font-medium"
        >
          {row.yachtName}
        </Link>
      ) : (
        <span className="text-navy font-medium">{row.yachtName}</span>
      )}
      {row.contact && <div className="text-xs text-text-muted truncate">{row.contact}</div>}
    </div>
  )
}

const COMMON_LEAD = [
  { key: 'bookingId', header: 'Booking', render: (r) => <BookingCell row={r} /> },
  { key: 'yachtName', header: 'Yacht', render: (r) => <YachtCell row={r} /> },
  {
    key: 'startAt',
    header: 'Date',
    render: (r) => (
      <span className="whitespace-nowrap">
        {formatDate(r.startAt)}
        {r.hours != null && (
          <span className={`block text-xs ${r.hours < 0 ? 'text-status-offline' : 'text-text-muted'}`}>
            {r.hours} hrs
          </span>
        )}
      </span>
    ),
  },
  {
    key: 'bookingStatus',
    header: 'Status',
    render: (r) => (
      <Badge variant={STATUS_VARIANT[(r.bookingStatus || '').toUpperCase()] || 'default'}>
        {r.bookingStatus || '—'}
      </Badge>
    ),
  },
]

const ACTION_COLUMN = {
  key: 'breakdown',
  header: '',
  render: () => (
    <span className="inline-flex items-center gap-1 text-link text-xs font-medium whitespace-nowrap">
      Breakdown <Icon name="arrowRight" size={14} />
    </span>
  ),
}

export default function BookingRowsTable({ rows, variant = 'earnings', onOpen }) {
  const columns =
    variant === 'revenue'
      ? [
          ...COMMON_LEAD,
          { key: 'baseRate', header: 'Base', render: (r) => <Money value={r.baseRate} /> },
          { key: 'discountAmount', header: 'Discount', render: (r) => <Money value={r.discountAmount} /> },
          { key: 'netRevenue', header: 'Net revenue', render: (r) => <Money value={r.netRevenue} bold /> },
          { key: 'processingFee', header: 'Processing', render: (r) => <Money value={r.processingFee} /> },
          { key: 'staffCost', header: 'Staff', render: (r) => <Money value={r.staffCost} /> },
          { key: 'incidentals', header: 'Incidentals', render: (r) => <Money value={r.incidentals} /> },
          { key: 'kokomoShare', header: 'Kokomo', render: (r) => <Money value={r.kokomoShare} /> },
          {
            key: 'marinaCommonsCharge',
            header: 'Marina +',
            render: (r) => <Money value={r.marinaCommonsCharge} tone="credit" />,
          },
          { key: 'fuelCost', header: 'Fuel +', render: (r) => <Money value={r.fuelCost} tone="credit" /> },
          { key: 'ledgerTotal', header: 'Ledger', render: (r) => <Money value={r.ledgerTotal} /> },
          { key: 'ownerNet', header: 'Owner net', render: (r) => <Money value={r.ownerNet} bold /> },
          ACTION_COLUMN,
        ]
      : [
          ...COMMON_LEAD,
          { key: 'netRevenue', header: 'Net revenue', render: (r) => <Money value={r.netRevenue} /> },
          { key: 'kokomoShare', header: 'Kokomo share', render: (r) => <Money value={r.kokomoShare} /> },
          {
            key: 'reimbursed',
            header: 'Reimbursed',
            render: (r) => (
              <Money value={(r.marinaCommonsCharge ?? 0) + (r.fuelCost ?? 0)} tone="credit" />
            ),
          },
          { key: 'ownerGross', header: 'Owner gross', render: (r) => <Money value={r.ownerGross} /> },
          { key: 'ownerNet', header: 'Owner net', render: (r) => <Money value={r.ownerNet} bold /> },
          ACTION_COLUMN,
        ]

  return (
    <>
      {/* Desktop */}
      <div className="hidden lg:block">
        <Table
          caption={variant === 'revenue' ? 'Booking revenue breakdown' : 'Owner earnings by booking'}
          columns={columns}
          rows={rows}
          onRowClick={onOpen}
        />
      </div>

      {/* Mobile — the wide breakdown is unreadable as a table, so each booking
          becomes a card with the outcome first and the drawer one tap away. */}
      <ul className="lg:hidden divide-y divide-divider-blue/40">
        {rows.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              onClick={() => onOpen?.(r)}
              className="w-full text-left px-4 py-3.5 hover:bg-chip transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-xs text-link">{r.bookingId}</span>
                    <Badge variant={STATUS_VARIANT[r.bookingSource] || 'default'}>{r.bookingSource}</Badge>
                  </div>
                  <div className="font-semibold text-navy truncate mt-0.5">{r.yachtName}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] uppercase tracking-wide text-text-muted">Owner net</div>
                  <div className="font-bold text-navy tabular-nums">
                    {formatMoney(r.ownerNet, { dash: true })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 mt-1.5 text-xs text-text-muted">
                <span>{formatDate(r.startAt)}</span>
                <span className="tabular-nums">
                  Net revenue {formatMoney(r.netRevenue, { dash: true })}
                </span>
              </div>

              <div className="mt-1.5">
                <DataQualityChip row={r} />
              </div>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
