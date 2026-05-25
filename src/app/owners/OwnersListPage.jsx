import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card } from '../../components/ui/Card.jsx'
import Table from '../../components/ui/Table.jsx'
import Button from '../../components/ui/Button.jsx'
import Badge, { STATUS_VARIANT } from '../../components/ui/Badge.jsx'
import Icon from '../../components/ui/Icon.jsx'
import { Input, Select } from '../../components/ui/Input.jsx'
import { formatCurrency, formatDate, initials } from '../../lib/format.js'
import owners from '../../data/owners.json'

export default function OwnersListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')

  const rows = useMemo(() => {
    return owners.filter(o => {
      if (status !== 'all' && o.status !== status) return false
      if (!search) return true
      const q = search.toLowerCase()
      return [o.name, o.email, o.username, o.phone, o.company].some(f => f?.toLowerCase().includes(q))
    })
  }, [search, status])

  return (
    <div>
      <PageHeader
        title="Owners"
        subtitle="Manage yacht owner profiles, mappings, earnings, and payouts."
        actions={
          <>
            <Button variant="secondary"><Icon name="download" size={16} /> Export</Button>
            <Button variant="primary"><Icon name="plus" size={16} /> Add owner</Button>
          </>
        }
      />

      <Card className="!p-0">
        <div className="p-4 flex flex-wrap gap-3 items-end border-b border-divider-blue">
          <div className="flex-1 min-w-64">
            <Input label="Search" placeholder="Name, email, username, phone, company…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Select label="Status" value={status} onChange={e => setStatus(e.target.value)} className="max-w-40">
            <option value="all">All</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </Select>
        </div>

        <Table
          columns={[
            {
              key: 'name',
              header: 'Owner',
              render: o => (
                <div className="flex items-center gap-3">
                  <span
                    className="h-9 w-9 rounded-full text-white font-semibold flex items-center justify-center text-xs"
                    style={{ background: o.avatarColor }}
                  >
                    {initials(o.name)}
                  </span>
                  <div>
                    <div className="font-medium text-navy">{o.name}</div>
                    <div className="text-xs text-text-muted">{o.email}</div>
                  </div>
                </div>
              ),
            },
            { key: 'company', header: 'Company' },
            { key: 'yachts', header: 'Yachts', render: o => <span className="font-medium">{o.yachts}</span> },
            { key: 'earningsYTD', header: 'Earnings YTD', render: o => formatCurrency(o.earningsYTD) },
            { key: 'payoutPending', header: 'Payout pending', render: o => <span className={o.payoutPending > 0 ? 'text-navy font-medium' : 'text-text-muted'}>{formatCurrency(o.payoutPending)}</span> },
            { key: 'joined', header: 'Joined', render: o => formatDate(o.joined) },
            { key: 'status', header: 'Status', render: o => <Badge variant={STATUS_VARIANT[o.status]}>{o.status}</Badge> },
          ]}
          rows={rows}
          onRowClick={o => navigate(`/owners/${o.id}`)}
          empty="No owners match your filters."
        />
      </Card>
    </div>
  )
}
