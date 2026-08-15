/**
 * /reports — step one: choose an owner.
 *
 * Every documented reports curl scopes by `owner_id`, and the reports themselves
 * answer owner-shaped questions ("what did they earn", "how are their yachts
 * doing"), so the module opens on the owner list rather than an org-wide
 * dashboard. Whether `owner_id` is optional at all is plan Q60; the API layer
 * already tolerates its absence, so an "All owners" mode is a route away if the
 * answer says yes.
 *
 * Recently-viewed owners are kept in localStorage, mirroring the snapshot
 * lookup screen — reporting is repetitive work on a handful of owners.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card } from '../../components/ui/Card.jsx'
import Table from '../../components/ui/Table.jsx'
import Button from '../../components/ui/Button.jsx'
import Badge, { STATUS_VARIANT } from '../../components/ui/Badge.jsx'
import Icon from '../../components/ui/Icon.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { Input } from '../../components/ui/Input.jsx'
import { formatCurrency, formatDate, initials } from '../../lib/format.js'
import { listOwners } from '../../api/owners.js'
import { readRecentOwners, rememberReportOwner } from './recentOwners.js'

const PAGE_SIZE = 25

export default function ReportsOwnerPickerPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ owners: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [recent] = useState(readRecentOwners)

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim())
      setPage(1)
    }, 400)
    return () => clearTimeout(t)
  }, [search])

  useEffect(() => {
    let active = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading flag for the fetch below
    setLoading(true)
    setError('')
    listOwners({ page, limit: PAGE_SIZE, search: debounced || undefined })
      .then((res) => active && setData(res))
      .catch((err) => active && setError(err?.message || 'Failed to load owners.'))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [page, debounced, reloadKey])

  const open = useCallback(
    (owner) => {
      rememberReportOwner(owner)
      navigate(`/reports/${owner.id}/earnings`)
    },
    [navigate]
  )

  const { owners, total } = data
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const to = Math.min(page * PAGE_SIZE, total)

  const columns = useMemo(
    () => [
      {
        key: 'name',
        header: 'Owner',
        render: (o) => (
          <div className="flex items-center gap-3">
            <span
              className="h-9 w-9 shrink-0 rounded-full text-white font-semibold flex items-center justify-center text-xs"
              style={{ background: o.avatarColor }}
            >
              {initials(o.name)}
            </span>
            <div className="min-w-0">
              <div className="font-medium text-navy truncate">{o.name}</div>
              <div className="text-xs text-text-muted truncate">{o.email || `@${o.username}`}</div>
            </div>
          </div>
        ),
      },
      { key: 'company', header: 'Company', render: (o) => o.company || '—' },
      {
        key: 'yachts',
        header: 'Yachts',
        render: (o) => <span className="font-semibold tabular-nums">{o.yachts}</span>,
      },
      {
        key: 'earningsYTD',
        header: 'Earnings YTD',
        render: (o) => <span className="tabular-nums">{formatCurrency(o.earningsYTD)}</span>,
      },
      {
        key: 'payoutPending',
        header: 'Payout pending',
        render: (o) => (
          <span className={`tabular-nums ${o.payoutPending > 0 ? 'text-navy font-semibold' : 'text-text-muted'}`}>
            {formatCurrency(o.payoutPending)}
          </span>
        ),
      },
      { key: 'joined', header: 'Joined', render: (o) => formatDate(o.joined) },
      {
        key: 'status',
        header: 'Status',
        render: (o) => <Badge variant={STATUS_VARIANT[o.status] || 'default'}>{o.status || '—'}</Badge>,
      },
      {
        key: 'go',
        header: '',
        render: () => (
          <span className="inline-flex items-center gap-1 text-link text-xs font-medium whitespace-nowrap">
            Open reports <Icon name="arrowRight" size={14} />
          </span>
        ),
      },
    ],
    []
  )

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Earnings, yacht performance, fuel, monthly trends and the ledger — for one owner at a time."
        actions={
          <Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
            <Icon name="refresh" size={18} className={loading ? 'animate-spin' : ''} /> Refresh
          </Button>
        }
      />

      {recent.length > 0 && !debounced && (
        <div className="mb-4">
          <div className="text-xs font-medium text-text-muted mb-2">Recently viewed</div>
          <div className="flex flex-wrap gap-2">
            {recent.map((o) => (
              <Link
                key={o.id}
                to={`/reports/${o.id}/earnings`}
                className="inline-flex items-center gap-2 h-9 pl-3 pr-3.5 rounded-xl bg-white border border-divider-blue text-sm text-text-slate hover:border-border-blue hover:text-navy transition-colors"
              >
                <Icon name="chart" size={14} className="text-text-muted" />
                <span className="font-medium">{o.name}</span>
                {o.company && <span className="text-xs text-text-muted">· {o.company}</span>}
              </Link>
            ))}
          </div>
        </div>
      )}

      <Card className="!p-0">
        <div className="p-4 border-b border-divider-blue">
          <Input
            label="Find an owner"
            placeholder="Name, email, username, phone, company, yacht…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {error ? (
          <EmptyState
            icon="warning"
            title="Couldn’t load owners"
            hint={error}
            action={
              <Button variant="primary" onClick={() => setReloadKey((k) => k + 1)}>
                <Icon name="refresh" size={16} /> Try again
              </Button>
            }
          />
        ) : loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-text-muted">
            <Icon name="refresh" size={18} className="animate-spin" />
            <span>Loading owners…</span>
          </div>
        ) : (
          <>
            <Table
              caption="Owners"
              columns={columns}
              rows={owners}
              onRowClick={open}
              empty={
                debounced ? `No owner matches “${debounced}”.` : 'No owners yet.'
              }
            />

            {total > 0 && (
              <div className="flex items-center justify-between gap-4 px-4 py-3 border-t border-divider-blue text-sm text-text-muted">
                <span>
                  Showing <span className="font-semibold text-text-slate">{from}–{to}</span> of{' '}
                  <span className="font-semibold text-text-slate">{total}</span> owners
                </span>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    <Icon name="chevronLeft" size={16} /> Prev
                  </Button>
                  <span className="px-1 whitespace-nowrap">
                    Page {page} / {totalPages}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next <Icon name="chevronRight" size={16} />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  )
}
