/**
 * Tour Pricing — the second pillar: what a trip costs in each economy.
 *
 * Kokomo runs two: KYC (points-based membership) and KC (dollar charter). Both
 * are shown side by side, with the KC price marked as derived from the points
 * and the point-to-dollar rate.
 */
import { useCallback, useMemo, useState } from 'react'
import { Card } from '../../../components/ui/Card.jsx'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import EmptyState from '../../../components/ui/EmptyState.jsx'
import { Input } from '../../../components/ui/Input.jsx'
import { Dropdown } from '../../../components/ui/Dropdown.jsx'
import { useToast } from '../../../components/ui/Toast.jsx'
import useAsync from '../../../hooks/useAsync.js'
import { listTourPricing, getTourPricingCatalog } from '../../../api/finance.js'
import YachtPricingGroup from './YachtPricingGroup.jsx'
import { formatMoney, formatPoints } from '../../../lib/money.js'

const SORTS = [
  { value: 'yacht', label: 'Yacht name' },
  { value: 'priceDesc', label: 'Highest KC price' },
  { value: 'priceAsc', label: 'Lowest KC price' },
]

function Stat({ icon, label, value }) {
  return (
    <Card className="!p-4 flex items-center gap-3">
      <span className="h-11 w-11 rounded-xl bg-chip text-navy flex items-center justify-center shrink-0">
        <Icon name={icon} size={20} />
      </span>
      <div className="min-w-0">
        <div className="text-xs text-text-muted truncate">{label}</div>
        <div className="text-xl font-bold text-navy tabular-nums">{value}</div>
      </div>
    </Card>
  )
}

export default function TourPricingTab() {
  const toast = useToast()
  const fetchPricing = useCallback(() => listTourPricing(), [])
  const { data: rows, loading, error, reload, setData } = useAsync(fetchPricing, [])

  const [search, setSearch] = useState('')
  const [tourType, setTourType] = useState('')
  const [sort, setSort] = useState('yacht')

  // Unpriced tour types come from a per-yacht catalog endpoint, so this is
  // opt-in rather than automatic — it's one request per yacht in view.
  const [showUnpriced, setShowUnpriced] = useState(false)
  const [unpricedByYacht, setUnpricedByYacht] = useState({})
  const [unpricedLoading, setUnpricedLoading] = useState(false)

  // Stabilised so the memos below don't recompute on every render.
  const all = useMemo(() => rows ?? [], [rows])

  const tourTypeOptions = useMemo(() => {
    const seen = new Map()
    all.forEach((r) => {
      if (r.tourTypeId && !seen.has(r.tourTypeId)) seen.set(r.tourTypeId, r.tourTypeName)
    })
    return [
      { value: '', label: 'All tour types' },
      ...[...seen.entries()]
        .map(([value, label]) => ({ value, label }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    ]
  }, [all])

  const stats = useMemo(() => {
    const yachts = new Set(all.map((r) => r.yachtId))
    const prices = all.map((r) => r.kcPrice).filter((v) => v != null)
    const pts = all.map((r) => r.kycPoints).filter((v) => v != null)
    return {
      yachts: yachts.size,
      rows: all.length,
      topPrice: prices.length ? formatMoney(Math.max(...prices)) : '—',
      topPoints: pts.length ? `${formatPoints(Math.max(...pts))} pts` : '—',
    }
  }, [all])

  /** Filter, then group by yacht, then sort groups. */
  const groups = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = all.filter((r) => {
      if (tourType && r.tourTypeId !== tourType) return false
      if (!q) return true
      return (
        r.yachtName.toLowerCase().includes(q) || r.tourTypeName.toLowerCase().includes(q)
      )
    })

    const byYacht = new Map()
    filtered.forEach((r) => {
      if (!byYacht.has(r.yachtId)) {
        byYacht.set(r.yachtId, { yachtId: r.yachtId, yachtName: r.yachtName, rows: [] })
      }
      byYacht.get(r.yachtId).rows.push(r)
    })

    const list = [...byYacht.values()]
    list.forEach((g) => g.rows.sort((a, b) => a.tourTypeName.localeCompare(b.tourTypeName)))

    const maxPrice = (g) => Math.max(...g.rows.map((r) => r.kcPrice ?? 0))
    if (sort === 'priceDesc') list.sort((a, b) => maxPrice(b) - maxPrice(a))
    else if (sort === 'priceAsc') list.sort((a, b) => maxPrice(a) - maxPrice(b))
    else list.sort((a, b) => a.yachtName.localeCompare(b.yachtName))

    return list
  }, [all, search, tourType, sort])

  /** Replace the saved row from the PATCH response (authoritative for kc_price). */
  const handleSaved = useCallback(
    (updated) => {
      setData((prev) => (prev ?? []).map((r) => (r.id === updated.id ? updated : r)))
      toast.success(
        `${updated.yachtName} · ${updated.tourTypeName}`,
        `Now ${formatPoints(updated.kycPoints)} pts · ${formatMoney(updated.kcPrice)} KC.`
      )
    },
    [setData, toast]
  )

  const handleError = useCallback((message) => toast.error('Update failed', message), [toast])

  /** Load each yacht's full tour-type catalog and keep only the unpriced ones. */
  const loadUnpriced = useCallback(async () => {
    const yachtIds = [...new Set(all.map((r) => r.yachtId))]
    if (yachtIds.length === 0) return
    setUnpricedLoading(true)
    try {
      const results = await Promise.all(
        yachtIds.map((id) =>
          getTourPricingCatalog(id)
            .then((rows) => [id, rows.filter((r) => !r.isConfigured)])
            // A yacht whose catalog fails simply shows no unpriced rows rather
            // than failing the whole tab.
            .catch(() => [id, []])
        )
      )
      setUnpricedByYacht(Object.fromEntries(results))
    } finally {
      setUnpricedLoading(false)
    }
  }, [all])

  function toggleUnpriced() {
    const next = !showUnpriced
    setShowUnpriced(next)
    if (next && Object.keys(unpricedByYacht).length === 0) loadUnpriced()
  }

  const unpricedTotal = showUnpriced
    ? Object.values(unpricedByYacht).reduce((n, rows) => n + rows.length, 0)
    : 0

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-text-muted">
        <Icon name="refresh" size={18} className="animate-spin" />
        <span>Loading tour pricing…</span>
      </div>
    )
  }

  if (error) {
    return (
      <EmptyState
        icon="warning"
        title="Couldn’t load tour pricing"
        hint={error}
        action={
          <Button variant="primary" onClick={reload}>
            <Icon name="refresh" size={16} /> Try again
          </Button>
        }
      />
    )
  }

  return (
    <div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <Stat icon="anchor" label="Yachts priced" value={stats.yachts} />
        <Stat icon="calendar" label="Tour type prices" value={stats.rows} />
        <Stat icon="dollar" label="Highest KC price" value={stats.topPrice} />
        <Stat icon="spark" label="Highest KYC cost" value={stats.topPoints} />
      </div>

      <Card className="!p-4 mb-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-56">
            <Input
              label="Search"
              placeholder="Search by yacht or tour type…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Dropdown
            label="Tour type"
            value={tourType}
            onChange={setTourType}
            options={tourTypeOptions}
            className="w-56"
          />
          <Dropdown
            label="Sort by"
            value={sort}
            onChange={setSort}
            options={SORTS}
            className="w-48"
          />
          <Button variant="secondary" onClick={reload}>
            <Icon name="refresh" size={16} /> Refresh
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-3 border-t border-divider-blue/40">
          <div className="flex flex-wrap items-center gap-4 text-xs text-text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Badge variant="info">KYC</Badge> points-based membership
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Badge variant="warn">KC</Badge> dollar charter
            </span>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-text-slate cursor-pointer">
            <input
              type="checkbox"
              checked={showUnpriced}
              onChange={toggleUnpriced}
              className="h-4 w-4 accent-navy"
            />
            Show unpriced tour types
            {unpricedLoading && <Icon name="refresh" size={12} className="animate-spin" />}
            {showUnpriced && !unpricedLoading && unpricedTotal > 0 && (
              <span className="text-status-trip font-semibold">{unpricedTotal} found</span>
            )}
          </label>
        </div>

        {/* Which figure actually drives a booking is not obvious from this table,
            and getting it wrong means repricing the wrong economy. */}
        <div className="flex items-start gap-2 mt-3 rounded-xl bg-shell/60 border border-divider-blue/60 px-3.5 py-2.5">
          <Icon name="info" size={14} className="text-navy shrink-0 mt-0.5" />
          <p className="text-[11px] text-text-slate leading-relaxed">
            <span className="font-semibold">KYC bookings</span> are priced from the points
            and rate configured here.{' '}
            <span className="font-semibold">KC bookings</span> are priced from the charter
            receipt total, so the KC price below is a reference figure — editing it does not
            change what a KC charter is billed.
          </p>
        </div>
      </Card>

      {groups.length === 0 ? (
        <Card>
          <EmptyState
            icon="dollar"
            title="No tour pricing matches"
            hint={
              all.length === 0
                ? 'No tour pricing has been configured yet.'
                : 'Try a different search or tour type filter.'
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {groups.map((g) => (
            <YachtPricingGroup
              key={g.yachtId}
              group={g}
              unpriced={showUnpriced ? unpricedByYacht[g.yachtId] ?? [] : []}
              onSaved={handleSaved}
              onError={handleError}
            />
          ))}
        </div>
      )}
    </div>
  )
}
