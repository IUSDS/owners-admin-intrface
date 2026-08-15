/**
 * The per-owner report shell — identity, shared filters, seven routed sections.
 *
 * Sections are real URLs (not local tab state) so they deep-link, survive a
 * refresh and behave under the back button, matching Finance and Ledger. Each
 * tab link carries the current query string forward, which is what makes the
 * shared filter bar actually shared: switching tabs must not silently reset the
 * date window the admin just set.
 *
 * Owner identity is fetched here rather than read off a report row, because a
 * report that returns zero rows still has to name whose report it is.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import TabNav from '../../components/ui/TabNav.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import Badge, { STATUS_VARIANT } from '../../components/ui/Badge.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { initials } from '../../lib/format.js'
import { getOwner, getOwnerYachts } from '../../api/owners.js'
import RecomputeDialog from '../finance/recompute/RecomputeDialog.jsx'
import ReportFilterBar from './ReportFilterBar.jsx'
import { REPORT_TABS, tabForSlug } from './reportTabs.js'
import { rememberReportOwner } from './recentOwners.js'

/**
 * `/reports/:ownerId` → the Earnings tab, keeping the query string.
 *
 * A bare `<Navigate to="earnings" />` drops the search params, which would
 * silently discard the date range on any link that omits the section — exactly
 * the links people paste, like `/reports/{id}?start=…&end=…`.
 */
export function ReportsIndexRedirect() {
  const { search } = useLocation()
  return <Navigate to={`earnings${search}`} replace />
}

export default function ReportsOwnerLayout() {
  const { ownerId } = useParams()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()

  const [owner, setOwner] = useState(null)
  const [yachts, setYachts] = useState([])
  const [yachtsLoading, setYachtsLoading] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [recomputeOpen, setRecomputeOpen] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    setYachtsLoading(true)
    try {
      const o = await getOwner(ownerId, { includeDeleted: true })
      setOwner(o)
      rememberReportOwner(o)
    } catch (err) {
      setError(err?.message || 'Failed to load owner.')
    } finally {
      setLoading(false)
    }
    try {
      // The yacht filter degrades to "All yachts" if this fails; it must never
      // block the reports themselves.
      const y = await getOwnerYachts(ownerId)
      setYachts(y.yachts ?? [])
    } catch {
      setYachts([])
    } finally {
      setYachtsLoading(false)
    }
  }, [ownerId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    load()
  }, [load])

  const slug = pathname.split('/').filter(Boolean).pop()
  const activeTab = tabForSlug(slug) ?? REPORT_TABS[0]

  // Tab links keep the query string, so the shared filters travel with you.
  const tabs = useMemo(
    () =>
      REPORT_TABS.map((t) => ({
        to: `/reports/${ownerId}/${t.slug}${search}`,
        label: t.label,
      })),
    [ownerId, search]
  )

  const context = useMemo(
    () => ({ owner, ownerId, yachts, yachtsLoading, reload: load }),
    [owner, ownerId, yachts, yachtsLoading, load]
  )

  if (loading) {
    return (
      <div className="py-24 flex items-center justify-center gap-2 text-text-muted">
        <Icon name="refresh" size={20} className="animate-spin" />
        <span>Loading owner…</span>
      </div>
    )
  }

  if (error || !owner) {
    return (
      <EmptyState
        icon="warning"
        title="Owner not found"
        hint={error || `No owner with id ${ownerId}`}
        action={
          <Button variant="secondary" onClick={() => navigate('/reports')}>
            <Icon name="chevronLeft" size={16} /> Back to reports
          </Button>
        }
      />
    )
  }

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Reports', to: '/reports' }, { label: owner.name }]}
        title={
          // Wraps rather than forcing a minimum width: the shell gives `main`
          // very little room on a narrow viewport, and a non-wrapping title is
          // the difference between a cramped page and a broken one.
          <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
            {owner.pictureUrl ? (
              <img src={owner.pictureUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
            ) : (
              <span
                className="h-9 w-9 rounded-full text-white text-xs font-bold flex items-center justify-center"
                style={{ background: owner.avatarColor }}
                aria-hidden="true"
              >
                {initials(owner.name)}
              </span>
            )}
            {owner.name}
            <Badge variant={STATUS_VARIANT[owner.status] || 'default'}>{owner.status || '—'}</Badge>
          </span>
        }
        subtitle={activeTab.blurb}
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate(`/owners/${ownerId}`)}>
              <Icon name="users" size={16} /> Owner profile
            </Button>
            <Button variant="secondary" onClick={() => setRecomputeOpen(true)}>
              <Icon name="refresh" size={16} /> Recompute finance
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 -mt-3 mb-5 text-xs text-text-muted">
        {owner.company && <span>{owner.company}</span>}
        <span>
          {yachts.length || owner.yachts} yacht{(yachts.length || owner.yachts) === 1 ? '' : 's'}
        </span>
        <Link to={`/payouts?q=${encodeURIComponent(owner.name)}`} className="text-link hover:underline">
          Payout batches
        </Link>
        <Link to={`/ledger/entries?owner_id=${ownerId}`} className="text-link hover:underline">
          Full ledger
        </Link>
      </div>

      <ReportFilterBar reportKey={activeTab.key} yachts={yachts} yachtsLoading={yachtsLoading} />

      <div className="overflow-x-auto -mx-1 px-1 pb-1">
        <TabNav tabs={tabs} ariaLabel="Report sections" />
      </div>

      <div className="mt-5">
        <Outlet context={context} />
      </div>

      <RecomputeDialog
        open={recomputeOpen}
        onClose={() => setRecomputeOpen(false)}
        scope="owner"
        ownerId={ownerId}
        ownerName={owner.name}
        // Every figure on these tabs comes from the recomputed snapshots.
        onDone={() => load()}
      />
    </div>
  )
}
