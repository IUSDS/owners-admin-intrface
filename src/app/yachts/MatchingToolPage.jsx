import { useState } from 'react'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card } from '../../components/ui/Card.jsx'
import Table from '../../components/ui/Table.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import { Select } from '../../components/ui/Input.jsx'
import bookings from '../../data/bookings.json'
import yachts from '../../data/yachts.json'

export default function MatchingToolPage() {
  const unmatched = bookings.filter(b => !b.matched)
  const [picks, setPicks] = useState({})
  const [confirmed, setConfirmed] = useState({})

  function setPick(id, val) {
    setPicks(p => ({ ...p, [id]: val }))
  }

  function confirm(id) {
    if (!picks[id]) return
    setConfirmed(c => ({ ...c, [id]: picks[id] }))
  }

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Yachts', to: '/yachts' }, { label: 'Matching tool' }]}
        title="Yacht Matching Tool"
        subtitle="Map inconsistent booking vessel names to the correct yacht to reduce finance errors."
      />

      <Card className="!p-0">
        <Table
          columns={[
            { key: 'id', header: 'Booking' },
            { key: 'source', header: 'Source', render: b => <Badge variant="info">{b.source}</Badge> },
            { key: 'yachtName', header: 'Reported vessel name', render: b => <span className="text-text-slate font-medium">{b.yachtName}</span> },
            { key: 'bookingTotal', header: 'Total' },
            {
              key: 'match',
              header: 'Match to yacht',
              render: b => (
                <Select
                  value={picks[b.id] || ''}
                  onChange={e => setPick(b.id, e.target.value)}
                  className="!h-9 max-w-64"
                >
                  <option value="">Select yacht…</option>
                  {yachts.map(y => (
                    <option key={y.id} value={y.id}>{y.name}</option>
                  ))}
                </Select>
              ),
            },
            {
              key: 'action',
              header: 'Action',
              render: b => confirmed[b.id] ? (
                <Badge variant="success"><Icon name="check" size={12} /> Confirmed</Badge>
              ) : (
                <Button size="sm" disabled={!picks[b.id]} onClick={() => confirm(b.id)}>
                  Confirm match
                </Button>
              ),
            },
          ]}
          rows={unmatched}
          empty="All bookings are matched."
        />
      </Card>
    </div>
  )
}
