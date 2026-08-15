/**
 * /reports/:ownerId/ledger — GET /admin/reports/ledger.
 *
 * The row payload is field-for-field identical to `/admin/expense-ledger/entries`,
 * so it is mapped with the ledger module's own `mapLedgerEntry` and presented
 * with its own chips. No second vocabulary for the same data.
 *
 * ## Why the summary is split three ways
 *
 * The server sends `total_debit: "100.00"`, `total_credit: "40.00"`, `net: "60.00"`.
 * That arithmetic is right — but in the API doc's sample **6 of the 7 rows are
 * `source: "system"` recompute audit deltas**, each recording that the same $20
 * incidental moved. The one real admin row is a $20 debit that is already inside
 * the booking's `incidentals`. So "60.00" describes no actual sixty dollars.
 *
 * Showing that number alone, under a heading like "Net", would invite an admin
 * to deduct it from a payout. So the strip separates:
 *
 *   - **Admin entries** — money a person recorded. The figure that matters.
 *   - **System audit trail** — provenance. Explicitly not money to be summed.
 *   - **Server total** — the backend's own `net`, under a label that says what
 *     it includes.
 *
 * Raised with the backend as plan Q63.
 *
 * ## Filters
 *
 * `category`, `entry_type` and `status` are real server filters on THIS endpoint
 * (unlike the ledger module, where category had to stay client-side). There is
 * no `booking_id` filter, so booking narrowing is client-side over the loaded
 * page, with a visible escape to the ledger module for the server-filtered view.
 */
import { useMemo, useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import { Card } from '../../../components/ui/Card.jsx'
import Table from '../../../components/ui/Table.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import { Tile } from '../ReportSummaryStrip.jsx'
import useReportFilters from '../../../hooks/useReportFilters.js'
import useReportQuery from '../../../hooks/useReportQuery.js'
import { formatDateSafe } from '../../../lib/format.js'
import { formatMoney, formatMoneyDelta } from '../../../lib/money.js'
import { CategoryChip, EntryAmount, SourceChip, StatusChip } from '../../ledger/entries/LedgerChips.jsx'
import { isSystemEntry, isVoided, signedAmount } from '../../ledger/entries/categories.js'
import ReportSection from '../ReportSection.jsx'
import ReportToolbar, { ReportPagination } from '../ReportToolbar.jsx'
import useReportExport from '../useReportExport.js'

const CSV_COLUMNS = [
  { header: 'Entry ID', value: (e) => e.id },
  { header: 'Booking ID', value: (e) => e.bookingId },
  { header: 'Yacht ID', value: (e) => e.yachtId },
  { header: 'Expense date', value: (e) => e.expenseDate },
  { header: 'Item', value: (e) => e.expenseItem },
  { header: 'Category', value: (e) => e.category },
  { header: 'Entry type', value: (e) => e.entryType },
  { header: 'Source', value: (e) => e.source },
  { header: 'Status', value: (e) => e.status },
  { header: 'Base cost', value: (e) => e.srqCost },
  { header: 'Markup %', value: (e) => e.markUpPercentage },
  { header: 'Chargeable cost', value: (e) => e.chargeableCost },
  { header: 'Effect on owner', value: (e) => signedAmount(e) },
  { header: 'Old value', value: (e) => e.oldValue },
  { header: 'New value', value: (e) => e.newValue },
  { header: 'Delta', value: (e) => e.deltaAmount },
  { header: 'Created by', value: (e) => e.createdBy },
  { header: 'Created at', value: (e) => e.createdAt },
]

export default function ReportLedgerTab() {
  const { owner } = useOutletContext()
  const { ownerId } = useParams()
  const { filters, signature } = useReportFilters()
  const { rows, summary, unapplied, loading, error, reload, pagination } = useReportQuery('ledger', {
    filters,
    signature,
  })
  const [bookingFilter, setBookingFilter] = useState('')

  const { exporting, progress, run: runExport } = useReportExport({
    reportKey: 'ledger',
    filters,
    columns: CSV_COLUMNS,
    name: [owner?.name, 'ledger'].filter(Boolean).join('-'),
    noun: 'entries',
  })

  const split = useMemo(() => {
    const admin = rows.filter((e) => !isSystemEntry(e) && !isVoided(e))
    const system = rows.filter((e) => isSystemEntry(e))
    const voided = rows.filter((e) => isVoided(e))
    return {
      admin,
      system,
      voided,
      adminNet: admin.reduce((total, e) => total + signedAmount(e), 0),
    }
  }, [rows])

  const q = bookingFilter.trim().toLowerCase()
  const visible = q ? rows.filter((e) => String(e.bookingId ?? '').toLowerCase().includes(q)) : rows
  const paginated = pagination.totalPages > 1
  const pageScope = paginated ? ' on this page' : ''

  return (
    <>
      {/* Three groups, not one "net". See the file header. */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {loading ? (
          [0, 1, 2, 3].map((i) => (
            <Card key={i} className="!p-4">
              <div className="h-3 w-20 rounded bg-chip mb-3" />
              <div className="h-6 w-24 rounded bg-chip" />
            </Card>
          ))
        ) : (
          <>
            <Tile
              label="Admin entries"
              value={formatMoneyDelta(split.adminNet)}
              hint={`${split.admin.length} entr${split.admin.length === 1 ? 'y' : 'ies'} a person recorded${pageScope} — the money figure`}
              tone="hero"
              icon="users"
            />
            <Tile
              label="System audit rows"
              value={split.system.length}
              hint={`Written by recompute to record what moved${pageScope}. Not money — do not sum.`}
              tone="muted"
              icon="settings"
            />
            <Tile
              label="Entries"
              value={summary?.totalEntries ?? 0}
              hint="Server count for the current filters"
              tone="derived"
            />
            <Tile
              label="Server net"
              value={formatMoney(summary?.net, { dash: true })}
              hint={`Debit ${formatMoney(summary?.totalDebit, { dash: true })} − credit ${formatMoney(
                summary?.totalCredit,
                { dash: true }
              )}, audit rows included`}
              tone="muted"
              warn={split.system.length > 0}
            />
          </>
        )}
      </div>

      <ReportSection
        loading={loading}
        error={error}
        onRetry={reload}
        isEmpty={rows.length === 0}
        emptyIcon="book"
        emptyTitle="No ledger entries"
        emptyHint="Nothing has been charged or credited against this owner in the selected window."
        unapplied={unapplied}
      >
        <Card className="!p-0">
          <ReportToolbar
            pagination={pagination}
            noun="entries"
            loading={loading}
            onRefresh={reload}
            onExport={runExport}
            exporting={exporting}
            exportProgress={progress}
          >
            {/* Client-side: this endpoint has no booking_id filter. The escape
                hatch beneath the table goes to the one that does. */}
            <div className="relative">
              <Icon
                name="search"
                size={14}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
              />
              <input
                value={bookingFilter}
                onChange={(e) => setBookingFilter(e.target.value)}
                placeholder="Filter this page by booking #"
                aria-label="Filter the loaded entries by booking number"
                className="h-8 w-56 pl-8 pr-2 rounded-xl bg-white border border-divider-blue text-xs text-text-slate placeholder:text-text-placeholder focus:outline-none focus:border-border-blue"
              />
            </div>
          </ReportToolbar>

          {visible.length === 0 ? (
            <div className="py-12 text-center text-sm text-text-muted">
              No entry on this page matches “{bookingFilter}”.{' '}
              <Link
                to={`/ledger/entries?owner_id=${ownerId}&booking_id=${encodeURIComponent(bookingFilter.trim())}`}
                className="text-link hover:underline"
              >
                Search every page in the Ledger
              </Link>
            </div>
          ) : (
            <>
              <div className="hidden lg:block">
                <Table
                  caption="Ledger entries"
                  rows={visible}
                  columns={[
                    {
                      key: 'expenseDate',
                      header: 'Date',
                      render: (e) => (
                        <span className={isVoided(e) ? 'text-text-placeholder' : ''}>
                          {formatDateSafe(e.expenseDate)}
                        </span>
                      ),
                    },
                    {
                      key: 'expenseItem',
                      header: 'Item',
                      render: (e) => (
                        <span>
                          <span
                            className={[
                              'font-medium',
                              isVoided(e) ? 'text-text-placeholder line-through' : 'text-navy',
                            ].join(' ')}
                          >
                            {e.expenseItem}
                          </span>
                          {e.oldValue != null && e.newValue != null && (
                            <span className="block text-[11px] text-text-muted tabular-nums">
                              was {formatMoney(e.oldValue)} → {formatMoney(e.newValue)}
                            </span>
                          )}
                        </span>
                      ),
                    },
                    { key: 'category', header: 'Category', render: (e) => <CategoryChip category={e.category} /> },
                    {
                      key: 'bookingId',
                      header: 'Booking',
                      render: (e) =>
                        e.bookingId ? (
                          <Link
                            to={`/ledger/snapshots/${e.bookingId}`}
                            className="font-mono text-xs text-link hover:underline"
                          >
                            {e.bookingId}
                          </Link>
                        ) : (
                          <span className="text-text-placeholder">—</span>
                        ),
                    },
                    { key: 'source', header: 'Source', render: (e) => <SourceChip source={e.source} /> },
                    {
                      key: 'srqCost',
                      header: 'Base',
                      render: (e) => (
                        <span className="tabular-nums text-text-muted">
                          {formatMoney(e.srqCost, { dash: true })}
                        </span>
                      ),
                    },
                    {
                      key: 'amount',
                      header: 'Effect on owner',
                      render: (e) => <EntryAmount entry={e} />,
                    },
                    { key: 'status', header: 'Status', render: (e) => <StatusChip status={e.status} /> },
                  ]}
                />
              </div>

              <ul className="lg:hidden divide-y divide-divider-blue/40">
                {visible.map((e) => (
                  <li key={e.id} className="px-4 py-3.5">
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <SourceChip source={e.source} />
                        <CategoryChip category={e.category} />
                        {isVoided(e) && <StatusChip status={e.status} />}
                      </div>
                      <EntryAmount entry={e} className="shrink-0" />
                    </div>
                    <div
                      className={[
                        'font-semibold truncate',
                        isVoided(e) ? 'text-text-placeholder line-through' : 'text-navy',
                      ].join(' ')}
                    >
                      {e.expenseItem}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1 text-xs text-text-muted">
                      <span>{formatDateSafe(e.expenseDate)}</span>
                      {e.bookingId && (
                        <Link
                          to={`/ledger/snapshots/${e.bookingId}`}
                          className="font-mono text-link hover:underline"
                        >
                          #{e.bookingId}
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}

          <ReportPagination pagination={pagination} noun="entries" />
        </Card>

        <p className="mt-3 text-xs text-text-muted flex items-start gap-1.5">
          <Icon name="info" size={14} className="shrink-0 mt-0.5" />
          <span>
            This report is read-only. To add, correct or void an entry, open the{' '}
            <Link to={`/ledger/entries?owner_id=${ownerId}`} className="text-link hover:underline">
              Ledger
            </Link>
            {split.voided.length > 0 && (
              <>
                {' '}— {split.voided.length} voided{' '}
                {split.voided.length === 1 ? 'entry is' : 'entries are'} included above and{' '}
                {split.voided.length === 1 ? 'does' : 'do'} not affect any payout
              </>
            )}
            . Entries written by the recompute engine can’t be edited anywhere; they follow the
            snapshot that produced them.
          </span>
        </p>
      </ReportSection>
    </>
  )
}
