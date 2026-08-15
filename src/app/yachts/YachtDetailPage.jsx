import { useCallback, useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import Badge, { STATUS_VARIANT } from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import Modal from '../../components/ui/Modal.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { Combobox } from '../../components/ui/Dropdown.jsx'
import { initials } from '../../lib/format.js'
import { getYacht, getGeographyMap, assignYachtOwner, removeYachtOwner } from '../../api/yachts.js'
import { listOwners } from '../../api/owners.js'
import YachtFormModal from './YachtFormModal.jsx'

const AVATAR_COLORS = ['#0A66C2', '#3898FF', '#033D8B', '#245EA8']
function avatarColor(seed = '') {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

/** Spec tile in the hero strip. */
function Spec({ icon, label, value }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white/10 backdrop-blur-sm px-3.5 py-2.5 min-w-0">
      <Icon name={icon} size={18} className="text-white/70 shrink-0" />
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wide text-white/60">{label}</div>
        <div className="text-sm font-semibold text-white truncate">{value ?? '—'}</div>
      </div>
    </div>
  )
}

function AssignOwnerModal({ yacht, onClose, onDone }) {
  const [ownerSel, setOwnerSel] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const assignedIds = new Set(yacht.owners.map((o) => o.ownerId))

  const ownerFetcher = useCallback(
    (q) =>
      listOwners({ search: q, limit: 8 }).then((res) =>
        res.owners.map((o) => ({ value: o.id, label: o.name, hint: o.email, color: o.avatarColor }))
      ),
    []
  )

  async function handleAssign() {
    if (!ownerSel) return setError('Search and select an owner first.')
    if (assignedIds.has(ownerSel.value)) return setError('This owner is already assigned to the yacht.')
    setSaving(true)
    setError('')
    try {
      await assignYachtOwner(yacht.id, ownerSel.value)
      onDone()
      onClose()
    } catch (err) {
      setError(err?.message || 'Failed to assign owner.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Assign owner — ${yacht.name}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleAssign} disabled={saving || !ownerSel}>
            {saving && <Icon name="refresh" size={16} className="animate-spin" />}
            Assign owner
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {error && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-status-offline/10 text-status-offline text-sm">
            <Icon name="warning" size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}
        <p className="text-sm text-text-muted">
          Search by name — the owner&apos;s account is linked to this yacht automatically.
        </p>
        <Combobox
          value={ownerSel}
          onSelect={(opt) => {
            setOwnerSel(opt)
            setError('')
          }}
          onClear={() => setOwnerSel(null)}
          fetcher={ownerFetcher}
          placeholder="Type an owner’s name…"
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
      </div>
    </Modal>
  )
}

function RemoveOwnerModal({ yacht, owner, onClose, onDone }) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleRemove() {
    setSaving(true)
    setError('')
    try {
      await removeYachtOwner(yacht.id, owner.ownerId)
      onDone()
      onClose()
    } catch (err) {
      setError(err?.message || 'Failed to remove owner.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Remove owner"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleRemove} disabled={saving}>
            {saving && <Icon name="refresh" size={16} className="animate-spin" />}
            Remove owner
          </Button>
        </>
      }
    >
      {error && (
        <div className="flex items-center gap-2 px-3 py-2 mb-3 rounded-xl bg-status-offline/10 text-status-offline text-sm">
          <Icon name="warning" size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <p className="text-sm text-text-slate">
        Remove <span className="font-semibold text-navy">{owner.name}</span> from{' '}
        <span className="font-semibold text-navy">{yacht.name}</span>? The owner keeps their account —
        only the yacht mapping is removed.
      </p>
    </Modal>
  )
}

export default function YachtDetailPage() {
  const { yachtId } = useParams()
  const navigate = useNavigate()

  const [yacht, setYacht] = useState(null)
  const [geoMap, setGeoMap] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [editOpen, setEditOpen] = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)
  const [removeTarget, setRemoveTarget] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [y, map] = await Promise.all([
        getYacht(yachtId),
        getGeographyMap().catch(() => ({})),
      ])
      setYacht(y)
      setGeoMap(map)
    } catch (err) {
      setError(err?.message || 'Failed to load yacht.')
    } finally {
      setLoading(false)
    }
  }, [yachtId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() flips the loading flag for this fetch
    load()
  }, [load])

  if (loading) {
    return (
      <div className="py-24 flex items-center justify-center gap-2 text-text-muted">
        <Icon name="refresh" size={18} className="animate-spin" />
        <span>Loading yacht…</span>
      </div>
    )
  }

  if (error || !yacht) {
    return (
      <EmptyState
        icon="warning"
        title="Couldn’t load yacht"
        hint={error || 'Yacht not found.'}
        action={
          <Button variant="primary" onClick={() => navigate('/yachts')}>
            <Icon name="chevronLeft" size={16} /> Back to yachts
          </Button>
        }
      />
    )
  }

  const geoName = geoMap[yacht.geographyId]

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Yachts', to: '/yachts' }, { label: yacht.name }]}
        title={yacht.name}
        subtitle={[yacht.make, yacht.year, geoName].filter(Boolean).join(' · ') || 'Yacht profile'}
        actions={
          <>
            {/* Reports are owner-scoped, so this only exists once the yacht has
                an owner — and it lands pre-filtered to this yacht. */}
            {yacht.owners[0]?.ownerId && (
              <Link
                to={`/reports/${yacht.owners[0].ownerId}/yachts?yacht=${yacht.id}`}
                title={`Performance of ${yacht.name} within ${yacht.owners[0].name}’s reports`}
              >
                <Button variant="secondary">
                  <Icon name="chart" size={16} /> Performance
                </Button>
              </Link>
            )}
            <Link to={`/ledger/entries?yacht_id=${yacht.id}`}>
              <Button variant="secondary">
                <Icon name="book" size={16} /> View ledger
              </Button>
            </Link>
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              <Icon name="edit" size={16} /> Edit yacht
            </Button>
            <Button variant="primary" onClick={() => setAssignOpen(true)}>
              <Icon name="users" size={16} /> Assign owner
            </Button>
          </>
        }
      />

      {/* Hero band */}
      <div className="relative overflow-hidden rounded-2xl bg-hero shadow-card mb-4">
        <Icon name="anchor" size={160} className="absolute -right-8 -bottom-12 text-white/5" />
        <div className="relative p-5">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="h-12 w-12 rounded-2xl bg-white/15 text-white flex items-center justify-center">
              <Icon name="anchor" size={24} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-white text-lg font-semibold truncate">{yacht.name}</div>
              <div className="text-white/70 text-xs">{geoName || 'No geography set'}</div>
            </div>
            <Badge variant={STATUS_VARIANT[yacht.status] || 'default'} className="bg-white/15 !text-white">
              {yacht.currentStatus || yacht.status || '—'}
            </Badge>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Spec icon="anchor" label="Size" value={yacht.sizeFeet ? `${yacht.sizeFeet} ft` : null} />
            <Spec icon="users" label="Capacity" value={yacht.capacity ? `${yacht.capacity} guests` : null} />
            <Spec icon="settings" label="Make" value={yacht.make || null} />
            <Spec icon="calendar" label="Year" value={yacht.year || null} />
          </div>
        </div>
      </div>

      {/* Owners */}
      <Card>
        <CardHeader
          title={`Owners (${yacht.owners.length})`}
          subtitle="Owner accounts mapped to this yacht."
          action={
            <Button variant="secondary" size="sm" onClick={() => setAssignOpen(true)}>
              <Icon name="plus" size={14} /> Assign
            </Button>
          }
        />

        {yacht.owners.length === 0 ? (
          <EmptyState
            icon="users"
            title="No owners assigned"
            hint="Assign an owner so this yacht shows up in their portal."
            action={
              <Button variant="primary" onClick={() => setAssignOpen(true)}>
                <Icon name="plus" size={16} /> Assign owner
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {yacht.owners.map((o) => (
              <div
                key={o.ownershipId || o.ownerId}
                className="flex items-center gap-3 rounded-2xl border border-divider-blue/60 bg-shell/50 p-3.5"
              >
                <span
                  className="h-11 w-11 rounded-full text-white font-semibold text-sm flex items-center justify-center shrink-0"
                  style={{ background: avatarColor(o.ownerId) }}
                >
                  {initials(o.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/owners/${o.ownerId}`}
                    className="block font-medium text-navy hover:underline truncate"
                  >
                    {o.name}
                  </Link>
                  <div className="text-xs text-text-muted truncate">{o.email || '—'}</div>
                  {o.phone && <div className="text-xs text-text-muted truncate">{o.phone}</div>}
                </div>
                <button
                  type="button"
                  title="Remove owner from yacht"
                  onClick={() => setRemoveTarget(o)}
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-text-muted hover:text-status-offline hover:bg-status-offline/10 transition-colors shrink-0"
                >
                  <Icon name="trash" size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {editOpen && (
        <YachtFormModal yacht={yacht} onClose={() => setEditOpen(false)} onSaved={load} />
      )}
      {assignOpen && (
        <AssignOwnerModal yacht={yacht} onClose={() => setAssignOpen(false)} onDone={load} />
      )}
      {removeTarget && (
        <RemoveOwnerModal
          yacht={yacht}
          owner={removeTarget}
          onClose={() => setRemoveTarget(null)}
          onDone={load}
        />
      )}
    </div>
  )
}
