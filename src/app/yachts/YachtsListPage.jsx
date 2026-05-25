import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card } from '../../components/ui/Card.jsx'
import Table from '../../components/ui/Table.jsx'
import Button from '../../components/ui/Button.jsx'
import Badge, { STATUS_VARIANT } from '../../components/ui/Badge.jsx'
import Icon from '../../components/ui/Icon.jsx'
import { Input, Select } from '../../components/ui/Input.jsx'
import { formatCurrency } from '../../lib/format.js'
import yachts from '../../data/yachts.json'
import owners from '../../data/owners.json'

export default function YachtsListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')

  const rows = useMemo(() => {
    return yachts
      .map(y => ({ ...y, ownerName: owners.find(o => o.id === y.ownerId)?.name || '—' }))
      .filter(y => {
        if (status !== 'all' && y.status !== status) return false
        if (!search) return true
        const q = search.toLowerCase()
        return [y.name, y.make, y.ownerName].some(f => f?.toLowerCase().includes(q))
      })
  }, [search, status])

  return (
    <div>
      <PageHeader
        title="Yachts"
        subtitle="Yacht master list and owner mappings."
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate('/yachts/matching')}>
              <Icon name="filter" size={16} /> Matching tool
            </Button>
            <Button variant="primary"><Icon name="plus" size={16} /> Add yacht</Button>
          </>
        }
      />

      <Card className="!p-0">
        <div className="p-4 flex flex-wrap gap-3 items-end border-b border-divider-blue">
          <div className="flex-1 min-w-64">
            <Input label="Search" placeholder="Yacht name, make, owner…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Select label="Status" value={status} onChange={e => setStatus(e.target.value)} className="max-w-44">
            <option value="all">All</option>
            <option value="AVAILABLE">Available</option>
            <option value="ON_TRIP">On trip</option>
            <option value="OFFLINE">Offline</option>
          </Select>
        </div>
        <Table
          columns={[
            { key: 'name', header: 'Yacht', render: y => <span className="font-medium text-navy">{y.name}</span> },
            { key: 'ownerName', header: 'Owner' },
            { key: 'make', header: 'Make' },
            { key: 'year', header: 'Year' },
            { key: 'length', header: 'Length', render: y => `${y.length}'` },
            { key: 'bookingsThisMonth', header: 'Bookings MTD' },
            { key: 'revenueThisMonth', header: 'Revenue MTD', render: y => formatCurrency(y.revenueThisMonth) },
            { key: 'status', header: 'Status', render: y => <Badge variant={STATUS_VARIANT[y.status]}>{y.status}</Badge> },
          ]}
          rows={rows}
          onRowClick={y => navigate(`/yachts/${y.id}`)}
          empty="No yachts match your filters."
        />
      </Card>
    </div>
  )
}
