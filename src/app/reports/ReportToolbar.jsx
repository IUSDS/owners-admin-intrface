/**
 * The row-count / export / refresh strip, and the pager beneath the table.
 *
 * Split out because all seven reports need identical behaviour and identical
 * wording, and because two details are easy to get quietly wrong:
 *
 * 1. **The noun.** All seven reports report a count in the same `total` field,
 *    but a row is a booking on one, a yacht on another, a month on a third.
 *    "Showing 1–2 of 2 records" would be true and useless; the noun is passed in.
 * 2. **Partial exports.** `format=csv` is undocumented (plan Q64), so the file
 *    is built from rows this client fetched by walking `offset`. If that walk
 *    hits its cap the button says the file is partial rather than handing over
 *    something that looks complete.
 */
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'

export default function ReportToolbar({
  pagination,
  noun = 'rows',
  loading = false,
  onRefresh,
  onExport,
  exporting = false,
  exportProgress = null,
  children,
}) {
  const { from = 0, to = 0, total = 0 } = pagination ?? {}

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-divider-blue">
      <div className="text-sm text-text-muted">
        {total === 0 ? (
          <span>No {noun}</span>
        ) : (
          <span>
            Showing{' '}
            <span className="font-semibold text-text-slate tabular-nums">
              {from}–{to}
            </span>{' '}
            of <span className="font-semibold text-text-slate tabular-nums">{total}</span> {noun}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {children}
        {onExport && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onExport}
            disabled={exporting || total === 0}
          >
            <Icon name="download" size={14} className={exporting ? 'animate-spin' : ''} />
            {exporting
              ? exportProgress
                ? `Exporting ${exportProgress}…`
                : 'Exporting…'
              : 'Export CSV'}
          </Button>
        )}
        {onRefresh && (
          <Button variant="secondary" size="sm" onClick={onRefresh} disabled={loading}>
            <Icon name="refresh" size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </Button>
        )}
      </div>
    </div>
  )
}

export function ReportPagination({ pagination, noun = 'rows' }) {
  if (!pagination || pagination.totalPages <= 1) return null
  const { page, totalPages, canPrev, canNext, prev, next, total } = pagination

  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 border-t border-divider-blue text-sm text-text-muted">
      <span className="tabular-nums">
        Page {page} of {totalPages} · {total} {noun}
      </span>
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" disabled={!canPrev} onClick={prev}>
          <Icon name="chevronLeft" size={16} /> Prev
        </Button>
        <Button variant="secondary" size="sm" disabled={!canNext} onClick={next}>
          Next <Icon name="chevronRight" size={16} />
        </Button>
      </div>
    </div>
  )
}
