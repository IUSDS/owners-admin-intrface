import { useParams, Link } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import Badge, { STATUS_VARIANT } from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import { Textarea } from '../../components/ui/Input.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { formatDateTime } from '../../lib/format.js'
import flags from '../../data/flags.json'

export default function FlagDetailPage() {
  const { flagId } = useParams()
  const flag = flags.find(f => f.id === flagId)
  if (!flag) return <EmptyState title="Flag not found" />

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Flags', to: '/flags' }, { label: flag.id }]}
        title={flag.type}
        subtitle={`Raised ${formatDateTime(flag.createdAt)} · ${flag.assignedTo ? `Assigned to ${flag.assignedTo}` : 'Unassigned'}`}
        actions={
          <>
            <Button variant="secondary"><Icon name="refresh" size={16} /> Recompute booking</Button>
            <Button variant="primary"><Icon name="check" size={16} /> Resolve</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader title="Details" />
            <div className="space-y-2 text-sm">
              <Row k="Status" v={<Badge variant={STATUS_VARIANT[flag.status]}>{flag.status}</Badge>} />
              <Row k="Type" v={<code className="text-navy">{flag.type}</code>} />
              <Row k="Booking" v={flag.bookingId ? <Link to={`/bookings/KC/${flag.bookingId}`} className="text-navy hover:underline">{flag.bookingId}</Link> : '—'} />
              <Row k="Yacht" v={flag.yachtName || '—'} />
              <Row k="Owner" v={flag.ownerName || '—'} />
              <Row k="Assigned to" v={flag.assignedTo || '—'} />
              <Row k="Created" v={formatDateTime(flag.createdAt)} />
            </div>
          </Card>

          <Card>
            <CardHeader title="Note" />
            <p className="text-sm text-text-slate">{flag.note}</p>
          </Card>

          <Card>
            <CardHeader title="Payload" />
            <pre className="bg-chip text-navy text-xs rounded-xl p-4 overflow-x-auto">
{JSON.stringify(flag.payload, null, 2)}
            </pre>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Add admin note" />
            <Textarea placeholder="Describe what you did to investigate…" />
            <Button variant="primary" className="mt-3 w-full">Save note</Button>
          </Card>
          <Card>
            <CardHeader title="Actions" />
            <div className="space-y-2">
              <Button variant="secondary" className="w-full">Assign to me</Button>
              <Button variant="secondary" className="w-full">Mark in review</Button>
              <Button variant="danger" className="w-full">Ignore flag</Button>
              <Button variant="secondary" className="w-full">Reopen</Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

function Row({ k, v }) {
  return (
    <div className="flex justify-between py-2 border-b border-divider-blue/40 last:border-b-0">
      <span className="text-text-muted">{k}</span>
      <span className="text-text-slate font-medium">{v}</span>
    </div>
  )
}
