import PageHeader from '../../components/ui/PageHeader.jsx'
import { Card } from '../../components/ui/Card.jsx'
import Icon from '../../components/ui/Icon.jsx'

const COPY = {
  Ledger: 'Manual ledger entries, system-generated deltas, exports, and reconciliation views land here.',
  Payouts: 'Owner payout batches, approvals, mark-as-paid workflow, and adjustments land here.',
  Reports: 'Owner earnings, yacht performance, ledger, payouts, flags, and KC vs KYC reports land here.',
  Settings: 'Admin users, roles, permissions, and integration configuration land here.',
  'Audit Logs': 'Searchable timeline of every sensitive admin action with before/after diffs.',
}

export default function ComingSoonPage({ title }) {
  return (
    <div>
      <PageHeader title={title} subtitle="Planned for Phase 2." />
      <Card className="!p-0">
        <div className="p-12 flex flex-col items-center text-center">
          <div className="h-16 w-16 rounded-2xl bg-hero text-white flex items-center justify-center mb-4">
            <Icon name="spark" size={28} />
          </div>
          <h2 className="text-xl font-bold text-navy">{title} — Coming in Phase 2</h2>
          <p className="text-text-muted text-sm mt-2 max-w-md">{COPY[title]}</p>
        </div>
      </Card>
    </div>
  )
}
