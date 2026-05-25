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
import yachts from '../../data/yachts.json'
import owners from '../../data/owners.json'
import bookings from '../../data/bookings.json'
import finance from '../../data/finance.json'
import ledger from '../../data/ledger.json'

export default function YachtDetailPage() {
  const { yachtId } = useParams()
  const yacht = yachts.find(y => y.id === yachtId)
  if (!yacht) return <EmptyState title="Yacht not found" />

  const owner = owners.find(o => o.id === yacht.ownerId)
  const yBookings = bookings.filter(b => b.yachtId === yachtId)
  const yPricing = finance.tourPricing.filter(p => p.yacht === yacht.name)
  const yLedger = ledger.filter(l => l.yachtId === yachtId)

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Yachts', to: '/yachts' }, { label: yacht.name }]}
        title={yacht.name}
        subtitle={`${yacht.make} · ${yacht.year} · ${yacht.length}'`}
        actions={
          <>
            <Button variant="secondary"><Icon name="edit" size={16} /> Edit</Button>
            <Button variant="primary"><Icon name="users" size={16} /> Assign owner</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card><CardHeader title="Status" /><Badge variant={STATUS_VARIANT[yacht.status]}>{yacht.status}</Badge></Card>
        <Card><CardHeader title="Owner" />{owner ? <Link to={`/owners/${owner.id}`} className="text-navy font-medium hover:underline">{owner.name}</Link> : <span className="text-text-muted">Unassigned</span>}</Card>
        <Card><CardHeader title="Bookings MTD" /><div className="text-2xl font-bold text-navy">{yacht.bookingsThisMonth}</div></Card>
        <Card><CardHeader title="Revenue MTD" /><div className="text-2xl font-bold text-navy">{formatCurrency(yacht.revenueThisMonth)}</div></Card>
      </div>

      <Tabs
        tabs={[
          {
            value: 'bookings', label: `Bookings (${yBookings.length})`,
            content: (
              <Card className="!p-0">
                <Table
                  columns={[
                    { key: 'id', header: 'Booking #' },
                    { key: 'source', header: 'Source', render: b => <Badge variant={STATUS_VARIANT[b.source]}>{b.source}</Badge> },
                    { key: 'customer', header: 'Customer' },
                    { key: 'tourType', header: 'Tour' },
                    { key: 'date', header: 'Date', render: b => formatDate(b.date) },
                    { key: 'bookingTotal', header: 'Total', render: b => formatCurrency(b.bookingTotal) },
                  ]}
                  rows={yBookings}
                  empty="No bookings yet."
                />
              </Card>
            ),
          },
          {
            value: 'pricing', label: `Pricing (${yPricing.length})`,
            content: (
              <Card className="!p-0">
                <Table
                  columns={[
                    { key: 'tourType', header: 'Tour type' },
                    { key: 'kcPrice', header: 'KC price', render: p => formatCurrency(p.kcPrice) },
                    { key: 'kycPoints', header: 'KYC points' },
                    { key: 'pointToDollar', header: '$/point', render: p => `$${p.pointToDollar}` },
                  ]}
                  rows={yPricing}
                  empty="No tour pricing configured."
                />
              </Card>
            ),
          },
          {
            value: 'ledger', label: `Ledger (${yLedger.length})`,
            content: (
              <Card className="!p-0">
                <Table
                  columns={[
                    { key: 'date', header: 'Date', render: l => formatDate(l.date) },
                    { key: 'bookingId', header: 'Booking' },
                    { key: 'category', header: 'Category' },
                    { key: 'amount', header: 'Amount', render: l => formatCurrency(l.amount) },
                    { key: 'note', header: 'Note' },
                  ]}
                  rows={yLedger}
                  empty="No ledger activity."
                />
              </Card>
            ),
          },
          {
            value: 'snapshots', label: 'Snapshots',
            content: <EmptyState title="Snapshot viewer" hint="Booking snapshot diffs will appear here once finance recompute is wired." />,
          },
        ]}
      />
    </div>
  )
}
