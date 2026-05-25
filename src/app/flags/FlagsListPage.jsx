import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card } from '../../components/ui/Card.jsx'
import Table from '../../components/ui/Table.jsx'
import Badge, { STATUS_VARIANT } from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import { Input, Select } from '../../components/ui/Input.jsx'
import { formatDateTime } from '../../lib/format.js'
import flags from '../../data/flags.json'

const FLAG_TYPES = [
  'missing_pricing', 'unmatched_yacht', 'missing_owner_mapping', 'invalid_tour_type',
  'fuel_parse_error', 'negative_owner_payout', 'booking_amount_mismatch',
  'manual_review_required', 'duplicate_booking_snapshot', 'ledger_reconciliation_issue',
]

export default function FlagsListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [type, setType] = useState('all')
  const [status, setStatus] = useState('all')

  const rows = useMemo(() => {
    return flags.filter(f => {
      if (type !== 'all' && f.type !== type) return false
      if (status !== 'all' && f.status !== status) return false
      if (!search) return true
      const q = search.toLowerCase()
      return [f.bookingId, f.yachtName, f.ownerName, f.note].some(v => v?.toLowerCase().includes(q))
    })
  }, [search, type, status])

  return (
    <div>
      <PageHeader
        title="Admin Flags"
        subtitle="Manual review queue for pricing, mapping, and finance exceptions."
        actions={<Button variant="secondary"><Icon name="download" size={16} /> Export</Button>}
      />

      <Card className="!p-0">
        <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-3 border-b border-divider-blue">
          <Input label="Search" placeholder="Booking, yacht, note…" value={search} onChange={e => setSearch(e.target.value)} />
          <Select label="Type" value={type} onChange={e => setType(e.target.value)}>
            <option value="all">All types</option>
            {FLAG_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </Select>
          <Select label="Status" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="OPEN">Open</option>
            <option value="IN_REVIEW">In review</option>
            <option value="RESOLVED">Resolved</option>
            <option value="IGNORED">Ignored</option>
            <option value="REOPENED">Reopened</option>
          </Select>
          <Select label="Assignee"><option>Anyone</option></Select>
        </div>
        <Table
          columns={[
            { key: 'type', header: 'Type', render: f => <code className="text-xs text-navy">{f.type}</code> },
            { key: 'bookingId', header: 'Booking' },
            { key: 'yachtName', header: 'Yacht' },
            { key: 'ownerName', header: 'Owner', render: f => f.ownerName || <span className="text-text-muted">—</span> },
            { key: 'note', header: 'Note', render: f => <span className="text-text-slate line-clamp-1">{f.note}</span> },
            { key: 'assignedTo', header: 'Assigned', render: f => f.assignedTo || <span className="text-text-muted">Unassigned</span> },
            { key: 'createdAt', header: 'Created', render: f => formatDateTime(f.createdAt) },
            { key: 'status', header: 'Status', render: f => <Badge variant={STATUS_VARIANT[f.status]}>{f.status}</Badge> },
          ]}
          rows={rows}
          onRowClick={f => navigate(`/flags/${f.id}`)}
          empty="No flags match your filters."
        />
      </Card>
    </div>
  )
}
