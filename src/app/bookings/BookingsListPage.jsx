import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card } from '../../components/ui/Card.jsx'
import Table from '../../components/ui/Table.jsx'
import Badge, { STATUS_VARIANT } from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { Input } from '../../components/ui/Input.jsx'
import { Dropdown } from '../../components/ui/Dropdown.jsx'
import { formatCurrency, formatDate } from '../../lib/format.js'
import { listBookings } from '../../api/bookings.js'

const PAGE_SIZE = 50

const SOURCE_OPTIONS = [
  { value: '', label: 'All sources' },
  { value: 'KYC', label: 'KYC (FareHarbor)' },
  { value: 'KC', label: 'KC (Charters)' },
]

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'completed', label: 'Completed' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'pending', label: 'Pending' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'no_show', label: 'No show' },
]

const TOUR_OPTIONS = [
  { value: '', label: 'All tours' },
  { value: 'Full Day', label: 'Full Day' },
  { value: 'Half Day', label: 'Half Day' },
  { value: 'Sunset', label: 'Sunset' },
]

/** Booking total, or $0.00 when the source reported nothing. */
const total$ = (v) => formatCurrency(v ?? 0, { precise: true })

function bookingVariant(status) {
  return STATUS_VARIANT[(status || '').toUpperCase().replace(/\s+/g, '_')] || 'default'
}

function SourceBadge({ source }) {
  return <Badge variant={STATUS_VARIANT[source] || 'default'}>{source || '—'}</Badge>
}

export default function BookingsListPage() {
  const navigate = useNavigate()

  // Instant filters — source/status/tour refetch on change; bookingId filters
  // the loaded rows live (client-side). Only the date range is deferred.
  const [bookingId, setBookingId] = useState('')
  const [source, setSource] = useState('')
  const [status, setStatus] = useState('')
  const [tourType, setTourType] = useState('')

  // Date range: `dateFrom/dateTo` are the inputs; `appliedDates` is what was
  // committed with "Apply dates" and actually drives the fetch.
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [appliedDates, setAppliedDates] = useState({ from: '', to: '' })

  const [page, setPage] = useState(1)
  const [data, setData] = useState({ bookings: [], total: 0, page: 1, limit: PAGE_SIZE })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  // Instant server filters reset to page 1 on change.
  const pickSource = (v) => { setSource(v); setPage(1) }
  const pickStatus = (v) => { setStatus(v); setPage(1) }
  const pickTour = (v) => { setTourType(v); setPage(1) }

  function applyDates(e) {
    e?.preventDefault()
    setAppliedDates({ from: dateFrom, to: dateTo })
    setPage(1)
  }

  function clearAll() {
    setBookingId('')
    setSource('')
    setStatus('')
    setTourType('')
    setDateFrom('')
    setDateTo('')
    setAppliedDates({ from: '', to: '' })
    setPage(1)
    setReloadKey((k) => k + 1)
  }

  useEffect(() => {
    let active = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading flag for the fetch below
    setLoading(true)
    setError('')
    listBookings({
      page,
      limit: PAGE_SIZE,
      source: source || undefined,
      status: status || undefined,
      tourType: tourType || undefined,
      dateFrom: appliedDates.from || undefined,
      dateTo: appliedDates.to || undefined,
    })
      .then((res) => {
        if (active) setData(res)
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Failed to load bookings.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, source, status, tourType, appliedDates, reloadKey])

  // Live booking-id filter over the loaded page: matches from the first digit
  // onward (prefix), narrowing as the admin types.
  const idQuery = bookingId.trim()
  const visible = useMemo(
    () => (idQuery ? data.bookings.filter((b) => String(b.id).startsWith(idQuery)) : data.bookings),
    [data.bookings, idQuery]
  )

  const { total } = data
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const to = Math.min(page * PAGE_SIZE, total)
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const datesDirty = dateFrom !== appliedDates.from || dateTo !== appliedDates.to
  const anyActive =
    bookingId || source || status || tourType || dateFrom || dateTo || appliedDates.from || appliedDates.to

  const columns = useMemo(
    () => [
      {
        key: 'id',
        header: 'Booking #',
        render: (b) => <span className="font-mono text-xs font-medium text-navy">{b.id}</span>,
      },
      { key: 'source', header: 'Source', render: (b) => <SourceBadge source={b.source} /> },
      {
        key: 'yachtName',
        header: 'Yacht',
        render: (b) => <span className="font-medium text-text-slate">{b.yachtName}</span>,
      },
      { key: 'ownerName', header: 'Owner', render: (b) => b.ownerName || '—' },
      { key: 'tourType', header: 'Tour', render: (b) => b.tourType || '—' },
      { key: 'date', header: 'Date', render: (b) => formatDate(b.date) },
      {
        key: 'total',
        header: 'Total',
        render: (b) => <span className="font-semibold text-navy tabular-nums">{total$(b.total)}</span>,
      },
      {
        key: 'status',
        header: 'Status',
        render: (b) => <Badge variant={bookingVariant(b.status)}>{b.status || '—'}</Badge>,
      },
    ],
    []
  )

  function goToDetail(b) {
    navigate(`/bookings/${b.source || 'KC'}/${b.id}`)
  }

  const serverEmpty = !loading && !error && data.bookings.length === 0
  const filterEmpty = !loading && !error && data.bookings.length > 0 && visible.length === 0

  return (
    <div>
      <PageHeader
        title="Bookings"
        subtitle="Review every KYC (FareHarbor) and KC (Charters) booking across Kokomo."
        actions={
          <Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
            <Icon name="refresh" size={18} /> Refresh
          </Button>
        }
      />

      <Card className="!p-0 overflow-hidden">
        <div className="p-4 border-b border-divider-blue space-y-4">
          {/* Live booking-id filter */}
          <div>
            <span className="block text-xs font-medium text-text-muted mb-1">Booking ID</span>
            <div className="relative">
              <Icon
                name="search"
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
              />
              <input
                value={bookingId}
                onChange={(e) => setBookingId(e.target.value)}
                placeholder="Start typing a booking # to filter instantly…"
                inputMode="numeric"
                className="w-full h-10 pl-9 pr-9 rounded-xl bg-white border border-divider-blue text-sm text-text-slate placeholder:text-text-placeholder focus:outline-none focus:border-border-blue"
              />
              {bookingId && (
                <button
                  type="button"
                  onClick={() => setBookingId('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full flex items-center justify-center text-text-muted hover:bg-chip"
                  aria-label="Clear booking ID filter"
                >
                  <Icon name="close" size={14} />
                </button>
              )}
            </div>
            <p className="mt-1 text-[11px] text-text-muted">Filters the loaded bookings as you type.</p>
          </div>

          {/* Instant server filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Dropdown label="Source" value={source} onChange={pickSource} options={SOURCE_OPTIONS} />
            <Dropdown label="Status" value={status} onChange={pickStatus} options={STATUS_OPTIONS} />
            <Dropdown label="Tour type" value={tourType} onChange={pickTour} options={TOUR_OPTIONS} />
          </div>

          {/* Deferred date range — needs "Apply dates" */}
          <form onSubmit={applyDates} className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="flex-1">
              <Input
                label="From date"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>
            <div className="flex-1">
              <Input
                label="To date"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
            <Button type="submit" variant="primary" disabled={!datesDirty} className="w-full sm:w-auto">
              <Icon name="calendar" size={16} /> Apply dates
            </Button>
          </form>

          {anyActive && (
            <div className="flex justify-end">
              <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
                <Icon name="close" size={14} /> Clear all
              </Button>
            </div>
          )}
        </div>

        {error ? (
          <EmptyState
            icon="warning"
            title="Couldn’t load bookings"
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
            <span>Loading bookings…</span>
          </div>
        ) : serverEmpty ? (
          <EmptyState
            icon="book"
            title="No bookings found"
            hint={anyActive ? 'No bookings match your filters.' : 'Bookings will appear here once they sync.'}
            action={
              anyActive ? (
                <Button variant="secondary" onClick={clearAll}>
                  <Icon name="close" size={16} /> Clear all
                </Button>
              ) : null
            }
          />
        ) : filterEmpty ? (
          <EmptyState
            icon="search"
            title="No match on this page"
            hint={`No loaded booking starts with “${idQuery}”. Try another page, or refine the filters above.`}
            action={
              <Button variant="secondary" onClick={() => setBookingId('')}>
                <Icon name="close" size={16} /> Clear ID filter
              </Button>
            }
          />
        ) : (
          <>
            {/* Desktop: table */}
            <div className="hidden md:block">
              <Table columns={columns} rows={visible} onRowClick={goToDetail} />
            </div>

            {/* Mobile: stacked cards */}
            <ul className="md:hidden divide-y divide-divider-blue/40">
              {visible.map((b) => (
                <li key={b.id}>
                  <button
                    type="button"
                    onClick={() => goToDetail(b)}
                    className="w-full text-left px-4 py-3.5 hover:bg-chip transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <SourceBadge source={b.source} />
                      <Badge variant={bookingVariant(b.status)}>{b.status || '—'}</Badge>
                    </div>
                    <div className="font-semibold text-navy truncate">{b.yachtName}</div>
                    <div className="text-xs text-text-muted truncate mb-2">{b.ownerName || '—'}</div>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-text-muted">{formatDate(b.date)}</span>
                      <span className="font-semibold text-navy tabular-nums">{total$(b.total)}</span>
                    </div>
                    <div className="mt-1 text-[11px] text-text-placeholder font-mono truncate">
                      #{b.id} · {b.tourType || '—'}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {/* Footer: filtered count while id-filtering, else server pagination */}
        {!loading && !error && data.bookings.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-divider-blue text-sm text-text-muted">
            {idQuery ? (
              <span>
                <span className="font-semibold text-text-slate">{visible.length}</span> of{' '}
                <span className="font-semibold text-text-slate">{data.bookings.length}</span> on this page match{' '}
                <span className="font-mono text-text-slate">“{idQuery}”</span>
              </span>
            ) : (
              <span>
                Showing <span className="font-semibold text-text-slate">{from}–{to}</span> of{' '}
                <span className="font-semibold text-text-slate">{total}</span> bookings
              </span>
            )}
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <Icon name="chevronLeft" size={16} /> Prev
              </Button>
              <span className="px-1 whitespace-nowrap">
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
      </Card>
    </div>
  )
}
