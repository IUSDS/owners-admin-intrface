import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card } from '../../components/ui/Card.jsx'
import Table from '../../components/ui/Table.jsx'
import Button from '../../components/ui/Button.jsx'
import Badge, { STATUS_VARIANT } from '../../components/ui/Badge.jsx'
import Icon from '../../components/ui/Icon.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { Input } from '../../components/ui/Input.jsx'
import { Combobox } from '../../components/ui/Dropdown.jsx'
import { initials } from '../../lib/format.js'
import { listYachts, getYacht, getGeographyMap } from '../../api/yachts.js'
import { listOwners } from '../../api/owners.js'
import YachtFormModal from './YachtFormModal.jsx'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const SEARCH_MODES = [
  { value: 'name', label: 'Yacht name' },
  { value: 'owner', label: 'Owner' },
  { value: 'id', label: 'Yacht ID' },
]

const AVATAR_COLORS = ['#0A66C2', '#3898FF', '#033D8B', '#245EA8']
function avatarColor(seed = '') {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

/** Stacked owner avatars with names beside them. */
function OwnerStack({ owners, compact = false }) {
  if (!owners?.length) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-text-muted">
        <span className="h-1.5 w-1.5 rounded-full bg-status-trip" />
        No owner assigned
      </span>
    )
  }
  return (
    <div className="flex items-center gap-2 min-w-0">
      <div className="flex -space-x-2 shrink-0">
        {owners.slice(0, 3).map((o) => (
          <span
            key={o.ownerId}
            title={o.name}
            className="h-7 w-7 rounded-full ring-2 ring-white text-white text-[10px] font-semibold flex items-center justify-center"
            style={{ background: avatarColor(o.ownerId) }}
          >
            {initials(o.name)}
          </span>
        ))}
      </div>
      {!compact && (
        <span className="text-sm text-text-slate truncate">
          {owners.map((o) => o.name).join(', ')}
        </span>
      )}
      {owners.length > 3 && <span className="text-xs text-text-muted">+{owners.length - 3}</span>}
    </div>
  )
}

/** Small labelled spec chip used inside grid cards. */
function Spec({ label, value }) {
  return (
    <div className="rounded-xl bg-shell px-2.5 py-1.5 min-w-0">
      <div className="text-[10px] uppercase tracking-wide text-text-muted">{label}</div>
      <div className="text-sm font-semibold text-navy truncate">{value ?? '—'}</div>
    </div>
  )
}

function YachtCard({ yacht, geoName, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-left rounded-2xl overflow-hidden bg-white border border-divider-blue/40 shadow-card hover:shadow-elev hover:-translate-y-0.5 transition-all"
    >
      {/* Gradient header band */}
      <div className="relative bg-hero px-4 pt-4 pb-3">
        <Icon name="anchor" size={56} className="absolute -right-2 -bottom-3 text-white/10" />
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-white font-semibold truncate">{yacht.name}</div>
            <div className="text-white/70 text-xs mt-0.5 truncate">
              {geoName || 'No geography set'}
            </div>
          </div>
          <Badge variant={STATUS_VARIANT[yacht.status] || 'default'} className="shrink-0 bg-white/15 !text-white">
            {yacht.currentStatus || yacht.status || '—'}
          </Badge>
        </div>
      </div>

      <div className="p-4 space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <Spec label="Size" value={yacht.sizeFeet ? `${yacht.sizeFeet} ft` : null} />
          <Spec label="Guests" value={yacht.capacity} />
          <Spec label="Year" value={yacht.year} />
        </div>
        <OwnerStack owners={yacht.owners} />
      </div>
    </button>
  )
}

export default function YachtsListPage() {
  const navigate = useNavigate()

  const [mode, setMode] = useState('name')
  const [text, setText] = useState('')
  const [debouncedText, setDebouncedText] = useState('')
  const [ownerSel, setOwnerSel] = useState(null)
  const [view, setView] = useState('grid')

  const [yachts, setYachts] = useState([])
  const [geoMap, setGeoMap] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [createOpen, setCreateOpen] = useState(false)

  // Debounce the free-text search.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedText(text.trim()), 400)
    return () => clearTimeout(t)
  }, [text])

  // Geography names for cards/table (cached in the service).
  useEffect(() => {
    let alive = true
    getGeographyMap()
      .then((map) => {
        if (alive) setGeoMap(map)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    let alive = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading flag for the fetch below
    setLoading(true)
    setError('')

    let fetcher
    if (mode === 'id' || (mode === 'name' && UUID_RE.test(debouncedText))) {
      // Direct yacht-id lookup (also auto-detected when a UUID is pasted).
      fetcher = debouncedText
        ? getYacht(debouncedText).then((y) => [y])
        : listYachts()
    } else if (mode === 'owner') {
      fetcher = listYachts({ ownerId: ownerSel?.value })
    } else {
      fetcher = listYachts({ search: debouncedText || undefined })
    }

    fetcher
      .then((res) => {
        if (alive) setYachts(res)
      })
      .catch((err) => {
        if (!alive) return
        if (err?.status === 404) setYachts([])
        else setError(err?.message || 'Failed to load yachts.')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [mode, debouncedText, ownerSel, reloadKey])

  // Owner typeahead for the Combobox (maps owner name -> owner_id).
  const ownerFetcher = useCallback(
    (q) =>
      listOwners({ search: q, limit: 8 }).then((res) =>
        res.owners.map((o) => ({ value: o.id, label: o.name, hint: o.email, color: o.avatarColor }))
      ),
    []
  )

  const stats = useMemo(() => {
    const available = yachts.filter((y) => y.status === 'AVAILABLE').length
    const assigned = yachts.filter((y) => y.owners.length > 0).length
    return { total: yachts.length, available, assigned, unassigned: yachts.length - assigned }
  }, [yachts])

  const columns = useMemo(
    () => [
      {
        key: 'name',
        header: 'Yacht',
        render: (y) => (
          <div className="flex items-center gap-3">
            <span className="h-9 w-9 rounded-xl bg-chip text-navy flex items-center justify-center shrink-0">
              <Icon name="anchor" size={18} />
            </span>
            <div>
              <div className="font-medium text-navy">{y.name}</div>
              <div className="text-xs text-text-muted">{geoMap[y.geographyId] || 'No geography'}</div>
            </div>
          </div>
        ),
      },
      { key: 'sizeFeet', header: 'Size', render: (y) => (y.sizeFeet ? `${y.sizeFeet}'` : '—') },
      { key: 'capacity', header: 'Guests', render: (y) => y.capacity ?? '—' },
      { key: 'make', header: 'Make', render: (y) => y.make || '—' },
      { key: 'year', header: 'Year', render: (y) => y.year || '—' },
      { key: 'owners', header: 'Owners', render: (y) => <OwnerStack owners={y.owners} compact /> },
      {
        key: 'status',
        header: 'Status',
        render: (y) => (
          <Badge variant={STATUS_VARIANT[y.status] || 'default'}>{y.currentStatus || y.status || '—'}</Badge>
        ),
      },
    ],
    [geoMap]
  )

  function switchMode(next) {
    setMode(next)
    setText('')
    setDebouncedText('')
    setOwnerSel(null)
  }

  return (
    <div>
      <PageHeader
        title="Yachts"
        subtitle="Fleet master list — specs, geographies, and owner mappings."
        actions={
          <>
            <Button variant="ghost" onClick={() => navigate('/yachts/matching')}>
              <Icon name="filter" size={16} /> Matching tool
            </Button>
            <Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
              <Icon name="refresh" size={18} /> Refresh
            </Button>
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              <Icon name="plus" size={16} /> Add yacht
            </Button>
          </>
        }
      />

      {/* Fleet stat strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {[
          { icon: 'anchor', label: 'Total yachts', value: stats.total },
          { icon: 'check', label: 'Available', value: stats.available },
          { icon: 'users', label: 'With owners', value: stats.assigned },
          { icon: 'warning', label: 'Unassigned', value: stats.unassigned },
        ].map((s) => (
          <Card key={s.label} className="!p-4 flex items-center gap-3">
            <span className="h-11 w-11 rounded-xl bg-chip text-navy flex items-center justify-center shrink-0">
              <Icon name={s.icon} size={20} />
            </span>
            <div className="min-w-0">
              <div className="text-xs text-text-muted truncate">{s.label}</div>
              <div className="text-xl font-bold text-navy">{loading ? '…' : s.value}</div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="!p-0">
        {/* Search + filters */}
        <div className="p-4 border-b border-divider-blue space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Search-mode segmented control */}
            <div className="inline-flex rounded-xl bg-shell p-1 gap-1">
              {SEARCH_MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => switchMode(m.value)}
                  className={[
                    'h-8 px-3 rounded-lg text-xs font-medium transition-colors',
                    mode === m.value
                      ? 'bg-white text-navy shadow-card'
                      : 'text-text-muted hover:text-navy',
                  ].join(' ')}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* View toggle */}
            <div className="inline-flex rounded-xl bg-shell p-1 gap-1">
              {[
                { value: 'grid', icon: 'dashboard', title: 'Card view' },
                { value: 'table', icon: 'menu', title: 'Table view' },
              ].map((v) => (
                <button
                  key={v.value}
                  type="button"
                  title={v.title}
                  onClick={() => setView(v.value)}
                  className={[
                    'h-8 w-9 rounded-lg flex items-center justify-center transition-colors',
                    view === v.value ? 'bg-white text-navy shadow-card' : 'text-text-muted hover:text-navy',
                  ].join(' ')}
                >
                  <Icon name={v.icon} size={16} />
                </button>
              ))}
            </div>
          </div>

          {mode === 'owner' ? (
            <Combobox
              value={ownerSel}
              onSelect={setOwnerSel}
              onClear={() => setOwnerSel(null)}
              fetcher={ownerFetcher}
              placeholder="Search an owner by name — their yachts will be listed…"
              renderOption={(opt) => (
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-7 w-7 rounded-full text-white text-[10px] font-semibold flex items-center justify-center shrink-0"
                    style={{ background: opt.color }}
                  >
                    {initials(opt.label)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm">{opt.label}</span>
                    <span className="block truncate text-xs text-text-muted">{opt.hint}</span>
                  </span>
                </span>
              )}
            />
          ) : (
            <Input
              placeholder={
                mode === 'id'
                  ? 'Paste a yacht ID (UUID)…'
                  : 'Search yachts by name… (pasting a yacht ID works too)'
              }
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          )}
        </div>

        {error ? (
          <EmptyState
            icon="warning"
            title="Couldn’t load yachts"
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
            <span>Loading yachts…</span>
          </div>
        ) : yachts.length === 0 ? (
          <EmptyState icon="anchor" title="No yachts found" hint="Try a different search, or add a new yacht." />
        ) : view === 'grid' ? (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {yachts.map((y) => (
              <YachtCard
                key={y.id}
                yacht={y}
                geoName={geoMap[y.geographyId]}
                onClick={() => navigate(`/yachts/${y.id}`)}
              />
            ))}
          </div>
        ) : (
          <Table
            columns={columns}
            rows={yachts}
            onRowClick={(y) => navigate(`/yachts/${y.id}`)}
            empty="No yachts match your filters."
          />
        )}

        {!loading && !error && yachts.length > 0 && (
          <div className="px-4 py-3 border-t border-divider-blue text-sm text-text-muted">
            Showing <span className="font-semibold text-text-slate">{yachts.length}</span> yacht
            {yachts.length === 1 ? '' : 's'}
          </div>
        )}
      </Card>

      {createOpen && (
        <YachtFormModal
          onClose={() => setCreateOpen(false)}
          onSaved={(saved) => {
            setReloadKey((k) => k + 1)
            if (saved?.id) navigate(`/yachts/${saved.id}`)
          }}
        />
      )}
    </div>
  )
}
