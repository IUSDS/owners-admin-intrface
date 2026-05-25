import { useParams, Link } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import Table from '../../components/ui/Table.jsx'
import Badge, { STATUS_VARIANT } from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { formatCurrency, formatDate } from '../../lib/format.js'
import bookings from '../../data/bookings.json'
import owners from '../../data/owners.json'
import yachts from '../../data/yachts.json'
import ledger from '../../data/ledger.json'
import flags from '../../data/flags.json'
import finance from '../../data/finance.json'

export default function BookingDetailPage() {
  const { bookingId } = useParams()
  const booking = bookings.find(b => b.id === bookingId)
  if (!booking) return <EmptyState title="Booking not found" />

  const owner = owners.find(o => o.id === booking.ownerId)
  const yacht = yachts.find(y => y.id === booking.yachtId)
  const bLedger = ledger.filter(l => l.bookingId === booking.id)
  const bFlags = flags.filter(f => f.bookingId === booking.id)

  const baseRate = booking.bookingTotal
  const discount = Math.round(baseRate * (finance.rules.find(r => r.key === 'default_discount_pct').value / 100))
  const processing = Math.round((baseRate - discount) * (finance.rules.find(r => r.key === 'processing_fee_pct').value / 100))
  const staff = finance.rules.find(r => r.key === 'staff_cost_default').value
  const marina = finance.rules.find(r => r.key === 'marina_charge').value
  const fuelGal = 65
  const fuelPrice = finance.fuelSettings.active.pricePerGallon
  const fuelCost = Math.round(fuelGal * fuelPrice)
  const kokomoShare = Math.round(baseRate * 0.25)
  const ownerGross = baseRate - discount - kokomoShare
  const expenses = processing + staff + marina + fuelCost
  const ownerOwed = ownerGross - expenses

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Bookings', to: '/bookings' }, { label: booking.id }]}
        title={`Booking ${booking.id}`}
        subtitle={`${booking.tourType} · ${formatDate(booking.date)}`}
        actions={
          <>
            <Button variant="secondary"><Icon name="edit" size={16} /> Add note</Button>
            <Button variant="primary"><Icon name="refresh" size={16} /> Recompute finance</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader title="Source" />
          <Badge variant={STATUS_VARIANT[booking.source]}>{booking.source}</Badge>
        </Card>
        <Card>
          <CardHeader title="Status" />
          <Badge variant={STATUS_VARIANT[booking.status] || 'default'}>{booking.status}</Badge>
        </Card>
        <Card>
          <CardHeader title="Booking total" />
          <div className="text-2xl font-bold text-navy">{formatCurrency(booking.bookingTotal)}</div>
        </Card>
        <Card>
          <CardHeader title="Matched" />
          {booking.matched ? <Badge variant="success"><Icon name="check" size={12} /> Yes</Badge> : <Badge variant="danger">Unmatched</Badge>}
        </Card>
      </div>

      <Tabs
        tabs={[
          {
            value: 'summary', label: 'Summary',
            content: (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader title="Customer" />
                  <Row k="Name" v={booking.customer} />
                  <Row k="Tour" v={booking.tourType} />
                  <Row k="Add-ons" v={booking.addOns.length ? booking.addOns.join(', ') : '—'} />
                </Card>
                <Card>
                  <CardHeader title="Yacht & owner" />
                  <Row k="Yacht" v={yacht ? <Link to={`/yachts/${yacht.id}`} className="text-navy font-medium hover:underline">{yacht.name}</Link> : booking.yachtName} />
                  <Row k="Owner" v={owner ? <Link to={`/owners/${owner.id}`} className="text-navy font-medium hover:underline">{owner.name}</Link> : <span className="text-status-offline">Unmatched</span>} />
                  <Row k="Date" v={formatDate(booking.date)} />
                </Card>
              </div>
            ),
          },
          {
            value: 'finance', label: 'Finance breakdown',
            content: (
              <Card>
                <CardHeader title="Computed breakdown" subtitle="Demonstration values based on current finance rules." />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                  <Line k="Base rate" v={formatCurrency(baseRate)} />
                  <Line k="Discount" v={`− ${formatCurrency(discount)}`} negative />
                  <Line k="Processing fee" v={`− ${formatCurrency(processing)}`} negative />
                  <Line k="Staff cost" v={`− ${formatCurrency(staff)}`} negative />
                  <Line k="Marina charge" v={`− ${formatCurrency(marina)}`} negative />
                  <Line k={`Fuel (${fuelGal} gal × $${fuelPrice})`} v={`− ${formatCurrency(fuelCost)}`} negative />
                  <Line k="Kokomo share (25%)" v={`− ${formatCurrency(kokomoShare)}`} negative />
                  <Line k="Owner gross" v={formatCurrency(ownerGross)} bold />
                  <Line k="Total expenses" v={formatCurrency(expenses)} />
                  <Line k="Owed to owner" v={formatCurrency(ownerOwed)} bold highlight />
                </div>
              </Card>
            ),
          },
          {
            value: 'ledger', label: `Ledger (${bLedger.length})`,
            content: (
              <Card className="!p-0">
                <Table
                  columns={[
                    { key: 'date', header: 'Date', render: l => formatDate(l.date) },
                    { key: 'category', header: 'Category' },
                    { key: 'type', header: 'Type', render: l => <Badge variant={l.type === 'credit' ? 'success' : 'danger'}>{l.type}</Badge> },
                    { key: 'amount', header: 'Amount', render: l => formatCurrency(l.amount) },
                    { key: 'source', header: 'Source' },
                    { key: 'note', header: 'Note' },
                  ]}
                  rows={bLedger}
                  empty="No ledger entries."
                />
              </Card>
            ),
          },
          {
            value: 'snapshots', label: 'Snapshots',
            content: <EmptyState title="Snapshot history" hint="Will display hash, previous snapshot, current snapshot, and changed fields." />,
          },
          {
            value: 'flags', label: `Flags (${bFlags.length})`,
            content: (
              <Card className="!p-0">
                <Table
                  columns={[
                    { key: 'type', header: 'Type' },
                    { key: 'note', header: 'Note' },
                    { key: 'status', header: 'Status', render: f => <Badge variant={STATUS_VARIANT[f.status]}>{f.status}</Badge> },
                  ]}
                  rows={bFlags}
                  empty="No flags for this booking."
                />
              </Card>
            ),
          },
          {
            value: 'notes', label: 'Internal notes',
            content: <EmptyState title="Internal notes" hint="Stub — add note UI will live here." />,
          },
        ]}
      />
    </div>
  )
}

function Row({ k, v }) {
  return (
    <div className="flex justify-between py-2 border-b border-divider-blue/40 text-sm last:border-b-0">
      <span className="text-text-muted">{k}</span>
      <span className="text-text-slate font-medium">{v}</span>
    </div>
  )
}

function Line({ k, v, negative, bold, highlight }) {
  return (
    <div className={['flex justify-between py-2 border-b border-divider-blue/40 text-sm', highlight ? 'mt-2 pt-3 border-t-2 border-navy/60' : ''].join(' ')}>
      <span className={bold ? 'text-navy font-semibold' : 'text-text-muted'}>{k}</span>
      <span className={[bold ? 'text-navy font-bold' : 'text-text-slate', negative ? 'text-status-offline' : ''].join(' ')}>{v}</span>
    </div>
  )
}
