import { useState } from 'react'
import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import Table from '../../components/ui/Table.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import Drawer from '../../components/ui/Drawer.jsx'
import { Input } from '../../components/ui/Input.jsx'
import { formatCurrency, formatDate } from '../../lib/format.js'
import finance from '../../data/finance.json'

export default function FinancePage() {
  return (
    <div>
      <PageHeader
        title="Finance Control Center"
        subtitle="Manage revenue rules, fuel pricing, and tour pricing assumptions."
        actions={<Button variant="primary"><Icon name="refresh" size={16} /> Recompute all</Button>}
      />

      <Tabs
        tabs={[
          { value: 'rules', label: 'Financial Rules', content: <RulesTab /> },
          { value: 'fuel', label: 'Fuel Settings', content: <FuelTab /> },
          { value: 'pricing', label: 'Tour Pricing', content: <PricingTab /> },
        ]}
      />
    </div>
  )
}

function RulesTab() {
  const [editing, setEditing] = useState(null)
  return (
    <>
      <Card className="!p-0">
        <Table
          columns={[
            { key: 'label', header: 'Rule', render: r => <span className="font-medium text-navy">{r.label}</span> },
            { key: 'value', header: 'Value', render: r => <span className="text-text-slate">{r.value}{r.unit && ` ${r.unit}`}</span> },
            { key: 'key', header: 'Key', render: r => <code className="text-xs text-text-muted">{r.key}</code> },
            { key: 'action', header: '', render: r => <Button size="sm" variant="ghost" onClick={() => setEditing(r)}><Icon name="edit" size={14} /> Edit</Button> },
          ]}
          rows={finance.rules}
        />
      </Card>
      <Drawer
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing ? `Edit: ${editing.label}` : ''}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button variant="primary" onClick={() => setEditing(null)}>Save</Button>
          </div>
        }
      >
        {editing && (
          <div className="space-y-3">
            <Input label="Key" defaultValue={editing.key} disabled />
            <Input label={`Value (${editing.unit || 'plain'})`} defaultValue={editing.value} />
            <p className="text-xs text-text-muted">Phase 1 stub — changes are not persisted yet.</p>
          </div>
        )}
      </Drawer>
    </>
  )
}

function FuelTab() {
  const { active, history } = finance.fuelSettings
  const [open, setOpen] = useState(false)

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <Card className="lg:col-span-1">
          <CardHeader title="Active fuel price" />
          <div className="text-4xl font-bold text-navy">${active.pricePerGallon}<span className="text-base text-text-muted">/gal</span></div>
          <div className="text-xs text-text-muted mt-1">Since {formatDate(active.since)}</div>
          <Button variant="primary" className="mt-4" onClick={() => setOpen(true)}>
            <Icon name="edit" size={16} /> Update price
          </Button>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Price history" />
          <Table
            columns={[
              { key: 'id', header: 'Setting' },
              { key: 'pricePerGallon', header: 'Price/gal', render: h => `$${h.pricePerGallon}` },
              { key: 'since', header: 'Effective', render: h => formatDate(h.since) },
            ]}
            rows={history}
          />
        </Card>
      </div>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Update fuel price"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={() => setOpen(false)}>Apply</Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Input label="New price per gallon (USD)" defaultValue={active.pricePerGallon} />
          <Input label="Effective date" type="date" />
          <label className="flex items-center gap-2 text-sm text-text-slate">
            <input type="checkbox" /> Apply to future bookings only
          </label>
        </div>
      </Drawer>
    </>
  )
}

function PricingTab() {
  return (
    <Card className="!p-0">
      <Table
        columns={[
          { key: 'yacht', header: 'Yacht', render: p => <span className="font-medium text-navy">{p.yacht}</span> },
          { key: 'tourType', header: 'Tour type' },
          { key: 'kcPrice', header: 'KC price', render: p => p.kcPrice ? formatCurrency(p.kcPrice) : <span className="text-status-offline">missing</span> },
          { key: 'kycPoints', header: 'KYC points', render: p => p.kycPoints || '—' },
          { key: 'pointToDollar', header: '$/point', render: p => `$${p.pointToDollar}` },
          { key: 'action', header: '', render: () => <Button size="sm" variant="ghost"><Icon name="edit" size={14} /></Button> },
        ]}
        rows={finance.tourPricing}
      />
    </Card>
  )
}
