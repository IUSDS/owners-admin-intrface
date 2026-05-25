import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card } from '../../components/ui/Card.jsx'
import Table from '../../components/ui/Table.jsx'
import Badge, { STATUS_VARIANT } from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import { Input, Select } from '../../components/ui/Input.jsx'
import { formatCurrency, formatDate } from '../../lib/format.js'
import bookings from '../../data/bookings.json'

export default function BookingsListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [source, setSource] = useState('all')
  const [status, setStatus] = useState('all')

  const rows = useMemo(() => {
    return bookings.filter(b => {
      if (source !== 'all' && b.source !== source) return false
      if (status !== 'all' && b.status !== status) return false
      if (!search) return true
      const q = search.toLowerCase()
      return [b.id, b.yachtName, b.customer, b.tourType].some(f => f?.toLowerCase().includes(q))
    })
  }, [search, source, status])

  return (
    <div>
      <PageHeader
        title="Bookings"
        subtitle="All KYC (FareHarbor) and KC (Charters) bookings."
        actions={
          <>
            <Button variant="secondary"><Icon name="refresh" size={16} /> Sync now</Button>
            <Button variant="secondary"><Icon name="download" size={16} /> Export</Button>
          </>
        }
      />

      <Card className="!p-0">
        <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-3 border-b border-divider-blue">
          <Input label="Search" placeholder="Booking #, customer, yacht…" value={search} onChange={e => setSearch(e.target.value)} />
          <Select label="Source" value={source} onChange={e => setSource(e.target.value)}>
            <option value="all">All sources</option>
            <option value="KYC">KYC (FareHarbor)</option>
            <option value="KC">KC (Charters)</option>
          </Select>
          <Select label="Status" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="all">All</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PENDING_REVIEW">Pending review</option>
            <option value="COMPLETED">Completed</option>
          </Select>
          <Select label="Date">
            <option>Last 30 days</option>
            <option>This month</option>
            <option>Last month</option>
          </Select>
        </div>

        <Table
          columns={[
            { key: 'id', header: 'Booking #', render: b => <span className="font-medium text-navy">{b.id}</span> },
            { key: 'source', header: 'Source', render: b => <Badge variant={STATUS_VARIANT[b.source]}>{b.source}</Badge> },
            { key: 'yachtName', header: 'Yacht' },
            { key: 'customer', header: 'Customer' },
            { key: 'tourType', header: 'Tour' },
            { key: 'date', header: 'Date', render: b => formatDate(b.date) },
            { key: 'bookingTotal', header: 'Total', render: b => formatCurrency(b.bookingTotal) },
            { key: 'status', header: 'Status', render: b => <Badge variant={STATUS_VARIANT[b.status] || 'default'}>{b.status}</Badge> },
            { key: 'matched', header: 'Matched', render: b => b.matched ? <Badge variant="success"><Icon name="check" size={12} /></Badge> : <Badge variant="danger">!</Badge> },
          ]}
          rows={rows}
          onRowClick={b => navigate(`/bookings/${b.source}/${b.id}`)}
          empty="No bookings match your filters."
        />
      </Card>
    </div>
  )
}
