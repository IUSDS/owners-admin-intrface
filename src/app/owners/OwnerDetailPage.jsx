import { useParams } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import Table from '../../components/ui/Table.jsx'
import Badge, { STATUS_VARIANT } from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { formatCurrency, formatDate, initials } from '../../lib/format.js'
import owners from '../../data/owners.json'
import yachts from '../../data/yachts.json'
import bookings from '../../data/bookings.json'
import flags from '../../data/flags.json'
import ledger from '../../data/ledger.json'
import payouts from '../../data/payouts.json'

export default function OwnerDetailPage() {
  const { ownerId } = useParams()
  const owner = owners.find(o => o.id === ownerId)

  if (!owner) {
    return <EmptyState title="Owner not found" hint={`No owner with id ${ownerId}`} />
  }

  const ownerYachts = yachts.filter(y => y.ownerId === ownerId)
  const ownerBookings = bookings.filter(b => b.ownerId === ownerId)
  const ownerFlags = flags.filter(f => f.ownerName === owner.name)
  const ownerLedger = ledger.filter(l => l.ownerId === ownerId)
  const ownerPayouts = payouts.filter(p => p.ownerId === ownerId)

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Owners', to: '/owners' }, { label: owner.name }]}
        title={owner.name}
        subtitle={owner.company}
        actions={
          <>
            <Button variant="secondary"><Icon name="refresh" size={16} /> Reset password</Button>
            <Button variant="primary"><Icon name="edit" size={16} /> Edit profile</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
        <Card className="lg:col-span-1">
          <div className="flex flex-col items-center text-center">
            <span
              className="h-20 w-20 rounded-full text-white text-2xl font-bold flex items-center justify-center mb-3"
              style={{ background: owner.avatarColor }}
            >
              {initials(owner.name)}
            </span>
            <div className="font-semibold text-navy">{owner.name}</div>
            <div className="text-sm text-text-muted">@{owner.username}</div>
            <Badge variant={STATUS_VARIANT[owner.status]} className="mt-2">{owner.status}</Badge>
            <div className="w-full mt-4 space-y-1 text-sm text-left">
              <Row k="Email" v={owner.email} />
              <Row k="Phone" v={owner.phone} />
              <Row k="Company" v={owner.company} />
              <Row k="Joined" v={formatDate(owner.joined)} />
            </div>
          </div>
        </Card>

        <div className="lg:col-span-3 grid grid-cols-2 md:grid-cols-4 gap-4">
          <Mini label="Yachts" value={owner.yachts} />
          <Mini label="Bookings" value={ownerBookings.length} />
          <Mini label="Earnings YTD" value={formatCurrency(owner.earningsYTD)} />
          <Mini label="Payout pending" value={formatCurrency(owner.payoutPending)} />
        </div>
      </div>

      <Tabs
        tabs={[
          { value: 'profile', label: 'Profile', content: <ProfileTab owner={owner} /> },
          { value: 'yachts', label: `Yachts (${ownerYachts.length})`, content: <YachtsTab rows={ownerYachts} /> },
          { value: 'bookings', label: `Bookings (${ownerBookings.length})`, content: <BookingsTab rows={ownerBookings} /> },
          { value: 'earnings', label: 'Earnings', content: <EarningsTab owner={owner} /> },
          { value: 'ledger', label: `Ledger (${ownerLedger.length})`, content: <LedgerTab rows={ownerLedger} /> },
          { value: 'flags', label: `Flags (${ownerFlags.length})`, content: <FlagsTab rows={ownerFlags} /> },
          { value: 'payouts', label: `Payouts (${ownerPayouts.length})`, content: <PayoutsTab rows={ownerPayouts} /> },
          { value: 'activity', label: 'Activity', content: <ActivityTab /> },
        ]}
      />
    </div>
  )
}

function Row({ k, v }) {
  return (
    <div className="flex justify-between py-1 border-b border-divider-blue/40">
      <span className="text-text-muted">{k}</span>
      <span className="text-text-slate font-medium">{v}</span>
    </div>
  )
}

function Mini({ label, value }) {
  return (
    <Card className="!p-4">
      <div className="text-xs text-text-muted">{label}</div>
      <div className="text-xl font-bold text-navy mt-1">{value}</div>
    </Card>
  )
}

function ProfileTab({ owner }) {
  return (
    <Card>
      <CardHeader title="Profile details" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
        <Row k="Username" v={owner.username} />
        <Row k="Email" v={owner.email} />
        <Row k="Phone" v={owner.phone} />
        <Row k="Company" v={owner.company} />
        <Row k="Status" v={owner.status} />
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
          { key: 'name', header: 'Yacht' },
          { key: 'make', header: 'Make / Year', render: y => `${y.make} · ${y.year}` },
          { key: 'length', header: 'Length', render: y => `${y.length}'` },
          { key: 'status', header: 'Status', render: y => <Badge variant={STATUS_VARIANT[y.status]}>{y.status}</Badge> },
          { key: 'revenueThisMonth', header: 'Revenue MTD', render: y => formatCurrency(y.revenueThisMonth) },
        ]}
        rows={rows}
        empty="No yachts assigned."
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
          { key: 'source', header: 'Source', render: b => <Badge variant={STATUS_VARIANT[b.source]}>{b.source}</Badge> },
          { key: 'customer', header: 'Customer' },
          { key: 'tourType', header: 'Tour' },
          { key: 'date', header: 'Date', render: b => formatDate(b.date) },
          { key: 'bookingTotal', header: 'Total', render: b => formatCurrency(b.bookingTotal) },
          { key: 'status', header: 'Status', render: b => <Badge variant={STATUS_VARIANT[b.status] || 'default'}>{b.status}</Badge> },
        ]}
        rows={rows}
        empty="No bookings."
      />
    </Card>
  )
}

function EarningsTab({ owner }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Card><CardHeader title="YTD earnings" /><div className="text-3xl font-bold text-navy">{formatCurrency(owner.earningsYTD)}</div></Card>
      <Card><CardHeader title="Pending payout" /><div className="text-3xl font-bold text-navy">{formatCurrency(owner.payoutPending)}</div></Card>
      <Card><CardHeader title="Avg per booking" /><div className="text-3xl font-bold text-navy">{formatCurrency(Math.round(owner.earningsYTD / 24))}</div></Card>
    </div>
  )
}

function LedgerTab({ rows }) {
  return (
    <Card className="!p-0">
      <Table
        columns={[
          { key: 'date', header: 'Date', render: l => formatDate(l.date) },
          { key: 'bookingId', header: 'Booking' },
          { key: 'category', header: 'Category' },
          { key: 'type', header: 'Type', render: l => <Badge variant={l.type === 'credit' ? 'success' : 'danger'}>{l.type}</Badge> },
          { key: 'amount', header: 'Amount', render: l => <span className={l.type === 'credit' ? 'text-status-available font-medium' : 'text-status-offline font-medium'}>{l.type === 'credit' ? '+' : '−'}{formatCurrency(l.amount)}</span> },
          { key: 'source', header: 'Source', render: l => <Badge variant={l.source === 'system' ? 'muted' : 'info'}>{l.source}</Badge> },
          { key: 'note', header: 'Note' },
        ]}
        rows={rows}
        empty="No ledger entries."
      />
    </Card>
  )
}

function FlagsTab({ rows }) {
  return (
    <Card className="!p-0">
      <Table
        columns={[
          { key: 'type', header: 'Type' },
          { key: 'bookingId', header: 'Booking' },
          { key: 'note', header: 'Note' },
          { key: 'status', header: 'Status', render: f => <Badge variant={STATUS_VARIANT[f.status]}>{f.status}</Badge> },
        ]}
        rows={rows}
        empty="No flags raised for this owner."
      />
    </Card>
  )
}

function PayoutsTab({ rows }) {
  return (
    <Card className="!p-0">
      <Table
        columns={[
          { key: 'id', header: 'Batch' },
          { key: 'fromDate', header: 'Period', render: p => `${formatDate(p.fromDate)} → ${formatDate(p.toDate)}` },
          { key: 'gross', header: 'Gross', render: p => formatCurrency(p.gross) },
          { key: 'expenses', header: 'Expenses', render: p => formatCurrency(p.expenses) },
          { key: 'net', header: 'Net', render: p => <span className="font-semibold text-navy">{formatCurrency(p.net)}</span> },
          { key: 'status', header: 'Status', render: p => <Badge variant={STATUS_VARIANT[p.status]}>{p.status}</Badge> },
        ]}
        rows={rows}
        empty="No payouts yet."
      />
    </Card>
  )
}

function ActivityTab() {
  return <EmptyState icon="info" title="Activity log" hint="Phase 1 stub — audit trail will populate once admin actions are wired." />
}
