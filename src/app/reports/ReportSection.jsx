/**
 * The loading / error / empty wrapper every report tab shares.
 *
 * It also carries the "the server ignored this filter" banner. Each report
 * echoes back the filters it understood; when what comes back disagrees with
 * what we sent, the rows on screen are wider than the filter chips claim, and
 * saying so is the difference between a report and a guess.
 */
import { Card } from '../../components/ui/Card.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { FILTER_LABELS } from '../../hooks/useReportFilters.js'

export default function ReportSection({
  loading,
  error,
  onRetry,
  isEmpty,
  emptyIcon = 'chart',
  emptyTitle = 'Nothing to report',
  emptyHint,
  unapplied = [],
  children,
}) {
  return (
    <>
      {unapplied.length > 0 && !loading && !error && (
        <div
          role="status"
          className="mb-4 rounded-xl px-4 py-3 bg-status-trip/10 text-sm text-text-slate flex items-start gap-2"
        >
          <Icon name="warning" size={16} className="shrink-0 mt-0.5 text-status-trip" />
          <span>
            The server did not apply{' '}
            <span className="font-semibold">
              {unapplied.map((k) => FILTER_LABELS[k] ?? k).join(', ')}
            </span>
            . The figures below cover a wider set than the filter suggests — treat the totals as
            unfiltered on {unapplied.length === 1 ? 'that axis' : 'those axes'}.
          </span>
        </div>
      )}

      {error ? (
        <Card>
          <EmptyState
            icon="warning"
            title="Couldn’t load this report"
            hint={error}
            action={
              onRetry ? (
                <Button variant="primary" onClick={onRetry}>
                  <Icon name="refresh" size={16} /> Try again
                </Button>
              ) : null
            }
          />
        </Card>
      ) : loading ? (
        <Card>
          <div className="py-16 flex items-center justify-center gap-2 text-text-muted">
            <Icon name="refresh" size={18} className="animate-spin" />
            <span>Loading report…</span>
          </div>
        </Card>
      ) : isEmpty ? (
        <Card>
          <EmptyState icon={emptyIcon} title={emptyTitle} hint={emptyHint} />
        </Card>
      ) : (
        children
      )}
    </>
  )
}
