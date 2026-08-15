import { useCallback, useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import OwnerPayoutsTab from '../payouts/OwnerPayoutsTab.jsx'
import Table from '../../components/ui/Table.jsx'
import Modal from '../../components/ui/Modal.jsx'
import Badge, { STATUS_VARIANT } from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { Input } from '../../components/ui/Input.jsx'
import { formatCurrency, formatDate, initials } from '../../lib/format.js'
import {
  getOwner,
  getOwnerYachts,
  getOwnerBookings,
  updateOwner,
  deleteOwner,
  restoreOwner,
  resetOwnerPassword,
} from '../../api/owners.js'
import RecomputeDialog from '../finance/recompute/RecomputeDialog.jsx'

export default function OwnerDetailPage() {
  const { ownerId } = useParams()
  const navigate = useNavigate()

  const [owner, setOwner] = useState(null)
  const [yachts, setYachts] = useState({ total: 0, yachts: [] })
  const [bookings, setBookings] = useState({ total: 0, bookings: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [editOpen, setEditOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [recomputeOpen, setRecomputeOpen] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [o, y, b] = await Promise.all([
        getOwner(ownerId, { includeDeleted: true }),
        getOwnerYachts(ownerId).catch(() => ({ total: 0, yachts: [] })),
        getOwnerBookings(ownerId).catch(() => ({ total: 0, bookings: [] })),
      ])
      setOwner(o)
      setYachts(y)
      setBookings(b)
    } catch (err) {
      setError(err?.message || 'Failed to load owner.')
    } finally {
      setLoading(false)
    }
  }, [ownerId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    load()
  }, [load])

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
          <Button variant="secondary" onClick={() => navigate('/owners')}>
            <Icon name="chevronLeft" size={16} /> Back to owners
          </Button>
        }
      />
    )
  }

  // Soft-deleted owners come back with status "inactive" (or "deleted").
  const isDeleted = ['DELETED', 'INACTIVE'].includes(owner.status)

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Owners', to: '/owners' }, { label: owner.name }]}
        title={owner.name}
        subtitle={owner.company || `@${owner.username}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate(`/reports/${owner.id}/earnings`)}>
              <Icon name="chart" size={18} /> View reports
            </Button>
            {!isDeleted && (
              <Button variant="secondary" onClick={() => setRecomputeOpen(true)}>
                <Icon name="dollar" size={18} /> Recompute finance
              </Button>
            )}
            <Button variant="secondary" onClick={() => setResetOpen(true)}>
              <Icon name="refresh" size={18} /> Reset password
            </Button>
            {isDeleted ? (
              <Button variant="primary" onClick={() => setConfirmOpen(true)}>
                <Icon name="check" size={18} /> Restore
              </Button>
            ) : (
              <>
                <Button variant="primary" onClick={() => setEditOpen(true)}>
                  <Icon name="edit" size={18} /> Edit profile
                </Button>
                <Button variant="danger" onClick={() => setConfirmOpen(true)}>
                  <Icon name="trash" size={18} /> Delete
                </Button>
              </>
            )}
          </>
        }
      />

      {/* Compact stat strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <Mini icon="anchor" label="Yachts" value={yachts.total || owner.yachts} />
        <Mini icon="book" label="Bookings" value={bookings.total} />
        <Mini icon="dollar" label="Earnings YTD" value={formatCurrency(owner.earningsYTD)} />
        <Mini icon="wallet" label="Payout pending" value={formatCurrency(owner.payoutPending)} />
      </div>

      {/* Profile sidebar + tabbed detail */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-start">
        <Card className="lg:col-span-1">
          <div className="flex flex-col items-center text-center">
            {owner.pictureUrl ? (
              <img
                src={owner.pictureUrl}
                alt={owner.name}
                className="h-20 w-20 rounded-full object-cover mb-3"
              />
            ) : (
              <span
                className="h-20 w-20 rounded-full text-white text-2xl font-bold flex items-center justify-center mb-3"
                style={{ background: owner.avatarColor }}
              >
                {initials(owner.name)}
              </span>
            )}
            <div className="font-semibold text-navy text-lg">{owner.name}</div>
            <div className="text-sm text-text-muted">@{owner.username}</div>
            <Badge variant={STATUS_VARIANT[owner.status] || 'default'} className="mt-2">
              {owner.status || '—'}
            </Badge>
            <div className="w-full mt-4 space-y-1 text-left">
              <Row k="Email" v={owner.email} />
              <Row k="Phone" v={owner.phone} />
              <Row k="Company" v={owner.company} />
              <Row k="Joined" v={formatDate(owner.joined)} />
            </div>
          </div>
        </Card>

        <div className="lg:col-span-3">
          <Tabs
            tabs={[
              { value: 'profile', label: 'Profile', content: <ProfileTab owner={owner} /> },
              { value: 'yachts', label: `Yachts (${yachts.total})`, content: <YachtsTab rows={yachts.yachts} /> },
              { value: 'bookings', label: `Bookings (${bookings.total})`, content: <BookingsTab rows={bookings.bookings} /> },
              { value: 'earnings', label: 'Earnings', content: <EarningsTab owner={owner} bookingsCount={bookings.total} /> },
              { value: 'payouts', label: 'Payouts', content: <OwnerPayoutsTab ownerId={owner.id} /> },
            ]}
          />
        </div>
      </div>

      {editOpen && (
        <EditProfileModal
          owner={owner}
          onClose={() => setEditOpen(false)}
          onSaved={async () => {
            setEditOpen(false)
            await load()
          }}
        />
      )}

      {resetOpen && (
        <ResetPasswordModal owner={owner} onClose={() => setResetOpen(false)} />
      )}

      {confirmOpen && (
        <ConfirmStatusModal
          owner={owner}
          isDeleted={isDeleted}
          onClose={() => setConfirmOpen(false)}
          onDone={async () => {
            setConfirmOpen(false)
            await load()
          }}
        />
      )}

      <RecomputeDialog
        open={recomputeOpen}
        onClose={() => setRecomputeOpen(false)}
        scope="owner"
        ownerId={ownerId}
        ownerName={owner.name}
        // Earnings/payout figures on this page come from the recomputed snapshots.
        onDone={() => load()}
      />
    </div>
  )
}

function Row({ k, v }) {
  return (
    <div className="flex justify-between items-baseline gap-3 py-1.5 border-b border-divider-blue/40">
      <span className="text-text-muted shrink-0">{k}</span>
      <span className="text-text-slate font-medium text-right break-words min-w-0">{v || '—'}</span>
    </div>
  )
}

function Mini({ icon, label, value }) {
  return (
    <Card className="!p-4">
      <div className="flex items-center gap-3">
        <span className="h-11 w-11 shrink-0 rounded-xl bg-chip text-navy flex items-center justify-center">
          <Icon name={icon} size={22} />
        </span>
        <div className="min-w-0">
          <div className="text-xs text-text-muted truncate">{label}</div>
          <div className="text-xl font-bold text-navy truncate">{value}</div>
        </div>
      </div>
    </Card>
  )
}

function ProfileTab({ owner }) {
  return (
    <Card>
      <CardHeader title="Profile details" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1">
        <Row k="Username" v={owner.username} />
        <Row k="Status" v={owner.status} />
        <Row k="Email" v={owner.email} />
        <Row k="Phone" v={owner.phone} />
        <Row k="Company" v={owner.company} />
        <Row k="Driver’s license" v={owner.driversLicense} />
        <Row k="Address" v={owner.address} />
        <Row k="City" v={owner.city} />
        <Row k="State" v={owner.state} />
        <Row k="Zip code" v={owner.zipCode} />
        <Row k="Joined" v={formatDate(owner.joined)} />
      </div>
    </Card>
  )
}

function YachtsTab({ rows }) {
  return (
    <Card className="!p-0">
      <Table
        columns={[
          { key: 'name', header: 'Yacht', render: (y) => <span className="font-semibold text-navy">{y.name}</span> },
          {
            key: 'make',
            header: 'Make / Year',
            render: (y) => [y.make, y.year].filter(Boolean).join(' · ') || '—',
          },
          { key: 'length', header: 'Length', render: (y) => (y.length ? `${y.length}'` : '—') },
          { key: 'capacity', header: 'Capacity', render: (y) => y.capacity ?? '—' },
          {
            key: 'status',
            header: 'Status',
            render: (y) => <Badge variant={STATUS_VARIANT[(y.status || '').toUpperCase()] || 'default'}>{y.status || '—'}</Badge>,
          },
          { key: 'revenueThisMonth', header: 'Revenue MTD', render: (y) => formatCurrency(y.revenueThisMonth) },
        ]}
        rows={rows}
        empty="No yachts assigned to this owner."
      />
    </Card>
  )
}

function BookingsTab({ rows }) {
  return (
    <Card className="!p-0">
      <Table
        columns={[
          { key: 'id', header: 'Booking #' },
          { key: 'yachtName', header: 'Yacht', render: (b) => b.yachtName || '—' },
          { key: 'source', header: 'Source', render: (b) => <Badge variant={STATUS_VARIANT[b.source] || 'default'}>{b.source}</Badge> },
          { key: 'tourType', header: 'Tour', render: (b) => b.tourType || '—' },
          { key: 'date', header: 'Date', render: (b) => formatDate(b.date) },
          { key: 'bookingTotal', header: 'Total', render: (b) => formatCurrency(b.bookingTotal) },
          { key: 'status', header: 'Status', render: (b) => <Badge variant={STATUS_VARIANT[(b.status || '').toUpperCase()] || 'default'}>{b.status}</Badge> },
        ]}
        rows={rows}
        empty="No bookings for this owner."
      />
    </Card>
  )
}

function EarningsTab({ owner, bookingsCount }) {
  const avg = bookingsCount > 0 ? Math.round(owner.earningsYTD / bookingsCount) : 0
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Card><CardHeader title="YTD earnings" /><div className="text-3xl font-bold text-navy">{formatCurrency(owner.earningsYTD)}</div></Card>
      <Card><CardHeader title="Pending payout" /><div className="text-3xl font-bold text-navy">{formatCurrency(owner.payoutPending)}</div></Card>
      <Card><CardHeader title="Avg per booking" /><div className="text-3xl font-bold text-navy">{formatCurrency(avg)}</div></Card>
    </div>
  )
}

/* ---------------------------- Action modals ---------------------------- */

const EDIT_FIELDS = [
  { key: 'first_name', label: 'First name', from: 'firstName' },
  { key: 'middle_name', label: 'Middle name', from: 'middleName' },
  { key: 'last_name', label: 'Last name', from: 'lastName' },
  { key: 'email', label: 'Email', from: 'email', type: 'email' },
  { key: 'phone_number', label: 'Phone', from: 'phone' },
  { key: 'company_name', label: 'Company', from: 'company' },
  { key: 'address', label: 'Address', from: 'address' },
  { key: 'city', label: 'City', from: 'city' },
  { key: 'state', label: 'State', from: 'state' },
  { key: 'zip_code', label: 'Zip code', from: 'zipCode' },
  { key: 'drivers_license', label: 'Driver’s license', from: 'driversLicense' },
]

function seedForm(owner) {
  const seed = {}
  EDIT_FIELDS.forEach((f) => {
    seed[f.key] = owner[f.from] ?? ''
  })
  return seed
}

function EditProfileModal({ owner, onClose, onSaved }) {
  // Mounted fresh each time it opens, so the initializer seeds from the owner.
  const [form, setForm] = useState(() => seedForm(owner))
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setErr('')
    try {
      await updateOwner(owner.id, form)
      await onSaved()
    } catch (e2) {
      setErr(e2?.message || 'Failed to update owner.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Edit owner profile"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button variant="primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {EDIT_FIELDS.map((f) => (
          <Input
            key={f.key}
            label={f.label}
            type={f.type || 'text'}
            value={form[f.key] ?? ''}
            onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))}
          />
        ))}
        {err && <p className="sm:col-span-2 text-sm text-status-offline">{err}</p>}
      </form>
    </Modal>
  )
}

function ResetPasswordModal({ owner, onClose }) {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState(false)

  async function handleReset(e) {
    e.preventDefault()
    if (password.length < 6) {
      setErr('Password must be at least 6 characters.')
      return
    }
    setBusy(true)
    setErr('')
    try {
      await resetOwnerPassword(owner.id, password)
      setDone(true)
    } catch (e2) {
      setErr(e2?.message || 'Failed to reset password.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Reset owner password"
      size="sm"
      footer={
        done ? (
          <Button variant="primary" onClick={onClose}>Done</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button variant="primary" onClick={handleReset} disabled={busy}>
              {busy ? 'Resetting…' : 'Reset password'}
            </Button>
          </>
        )
      }
    >
      {done ? (
        <div className="flex items-start gap-2 text-status-available">
          <Icon name="check" size={20} className="mt-0.5" />
          <p className="text-text-slate">Password reset successfully for <span className="font-semibold">{owner.name}</span>.</p>
        </div>
      ) : (
        <form onSubmit={handleReset} className="space-y-3">
          <p className="text-sm text-text-muted">
            Set a new password for <span className="font-semibold text-navy">{owner.name}</span>.
          </p>
          <Input
            label="New password"
            type="text"
            autoComplete="new-password"
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {err && <p className="text-sm text-status-offline">{err}</p>}
        </form>
      )}
    </Modal>
  )
}

function ConfirmStatusModal({ owner, isDeleted, onClose, onDone }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function handleConfirm() {
    setBusy(true)
    setErr('')
    try {
      if (isDeleted) await restoreOwner(owner.id)
      else await deleteOwner(owner.id)
      await onDone()
    } catch (e2) {
      setErr(e2?.message || 'Action failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isDeleted ? 'Restore owner' : 'Delete owner'}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant={isDeleted ? 'primary' : 'danger'} onClick={handleConfirm} disabled={busy}>
            {busy ? 'Working…' : isDeleted ? 'Restore owner' : 'Delete owner'}
          </Button>
        </>
      }
    >
      <p className="text-text-slate">
        {isDeleted ? (
          <>Restore <span className="font-semibold text-navy">{owner.name}</span>? They will regain access to their account.</>
        ) : (
          <>Delete <span className="font-semibold text-navy">{owner.name}</span>? This soft-deletes the owner; you can restore them later.</>
        )}
      </p>
      {err && <p className="text-sm text-status-offline mt-3">{err}</p>}
    </Modal>
  )
}
