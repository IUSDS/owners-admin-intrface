import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card } from '../../components/ui/Card.jsx'
import Table from '../../components/ui/Table.jsx'
import Button from '../../components/ui/Button.jsx'
import Badge, { STATUS_VARIANT } from '../../components/ui/Badge.jsx'
import Icon from '../../components/ui/Icon.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { Input, Select } from '../../components/ui/Input.jsx'
import { formatCurrency, formatDate, initials } from '../../lib/format.js'
import { listOwners, listDeletedOwners } from '../../api/owners.js'

const PAGE_SIZE = 50

export default function OwnersListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState('active')
  const [page, setPage] = useState(1)

  const [data, setData] = useState({ owners: [], total: 0, page: 1, limit: PAGE_SIZE })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  // Debounce the search box so we don't hit the API on every keystroke.
  // (setState inside the timeout is async, so it also resets the page safely.)
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 400)
    return () => clearTimeout(t)
  }, [search])

  useEffect(() => {
    let active = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading flag for the fetch below
    setLoading(true)
    setError('')
    // Deleted owners come from a dedicated endpoint; active owners from the main list.
    const params = { page, limit: PAGE_SIZE, search: debouncedSearch || undefined }
    const fetcher = status === 'deleted' ? listDeletedOwners(params) : listOwners(params)
    fetcher
      .then((res) => {
        if (active) setData(res)
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Failed to load owners.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, debouncedSearch, status, reloadKey])

  const { owners, total } = data
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const to = Math.min(page * PAGE_SIZE, total)
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const columns = useMemo(
    () => [
      {
        key: 'name',
        header: 'Owner',
        render: (o) => (
          <div className="flex items-center gap-3">
            <span
              className="h-9 w-9 rounded-full text-white font-semibold flex items-center justify-center text-xs"
              style={{ background: o.avatarColor }}
            >
              {initials(o.name)}
            </span>
            <div>
              <div className="font-medium text-navy">{o.name}</div>
              <div className="text-xs text-text-muted">{o.email || '—'}</div>
            </div>
          </div>
        ),
      },
      { key: 'company', header: 'Company', render: (o) => o.company || '—' },
      { key: 'phone', header: 'Phone', render: (o) => o.phone || '—' },
      { key: 'yachts', header: 'Yachts', render: (o) => <span className="font-semibold">{o.yachts}</span> },
      { key: 'earningsYTD', header: 'Earnings YTD', render: (o) => formatCurrency(o.earningsYTD) },
      {
        key: 'payoutPending',
        header: 'Payout pending',
        render: (o) => (
          <span className={o.payoutPending > 0 ? 'text-navy font-semibold' : 'text-text-muted'}>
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
    ],
    []
  )

  return (
    <div>
      <PageHeader
        title="Owners"
        subtitle="Manage yacht owner profiles, mappings, earnings, and payouts."
        actions={
          <Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
            <Icon name="refresh" size={18} /> Refresh
          </Button>
        }
      />

      <Card className="!p-0">
        <div className="p-4 flex flex-wrap gap-3 items-end border-b border-divider-blue">
          <div className="flex-1 min-w-64">
            <Input
              label="Search"
              placeholder="Name, email, username, phone, company, yacht…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            className="max-w-44"
          >
            <option value="active">Active</option>
            <option value="deleted">Deleted</option>
          </Select>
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
              columns={columns}
              rows={owners}
              onRowClick={(o) => navigate(`/owners/${o.id}`)}
              empty="No owners match your filters."
            />

            {total > 0 && (
              <div className="flex items-center justify-between gap-4 px-4 py-3 border-t border-divider-blue text-sm text-text-muted">
                <span>
                  Showing <span className="font-semibold text-text-slate">{from}–{to}</span> of{' '}
                  <span className="font-semibold text-text-slate">{total}</span>
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <Icon name="chevronLeft" size={16} /> Prev
                  </Button>
                  <span className="px-1">
                    Page {page} / {totalPages}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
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
