import PageHeader from '../../components/ui/PageHeader.jsx'
import StatCard from '../../components/ui/StatCard.jsx'
import { Card, CardHeader } from '../../components/ui/Card.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import { Select } from '../../components/ui/Input.jsx'
import { formatCurrency, formatDateTime } from '../../lib/format.js'
import data from '../../data/dashboard.json'

export default function DashboardPage() {
  const { kpis, recentActivity, monthlyRevenue } = data
  const maxRevenue = Math.max(...monthlyRevenue.map(m => m.value))

  return (
    <div>
      <PageHeader
        title="Operations Dashboard"
        subtitle="Snapshot of finance, bookings, and flags across Kokomo Yacht Club & Charters."
        actions={
          <>
            <Button variant="secondary" size="md">
              <Icon name="refresh" size={16} /> Refresh
            </Button>
            <Button variant="primary" size="md">
              <Icon name="download" size={16} /> Export
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Select aria-label="Date range" defaultValue="this_month">
          <option value="this_month">This month</option>
          <option value="last_month">Last month</option>
          <option value="qtd">Quarter to date</option>
          <option value="ytd">Year to date</option>
        </Select>
        <Select aria-label="Source" defaultValue="all">
          <option value="all">All sources</option>
          <option value="KYC">KYC (FareHarbor)</option>
          <option value="KC">KC (Charters)</option>
        </Select>
        <Select aria-label="Yacht" defaultValue="all"><option value="all">All yachts</option></Select>
        <Select aria-label="Owner" defaultValue="all"><option value="all">All owners</option></Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard hero label="Revenue this month" value={formatCurrency(kpis.revenueThisMonth)} delta="↑ 5.9% vs last month" icon="dollar" />
        <StatCard label="Bookings this month" value={kpis.bookingsThisMonth} delta="↑ 12 vs last month" icon="calendar" />
        <StatCard label="Active owners" value={kpis.activeOwners} icon="users" />
        <StatCard label="Total yachts" value={kpis.totalYachts} icon="anchor" />
        <StatCard label="Payout pending" value={formatCurrency(kpis.payoutPending)} icon="wallet" />
        <StatCard label="Open admin flags" value={kpis.openFlags} delta={`${kpis.missingPricingIssues} missing pricing`} icon="flag" />
        <StatCard label="Active fuel price" value={`$${kpis.fuelPricePerGallon}/gal`} icon="spark" />
        <StatCard label="Active finance rules" value={kpis.activeFinanceRules} icon="settings" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Monthly revenue"
            subtitle="Last 6 months across both booking sources"
            action={<Button size="sm" variant="ghost">View report <Icon name="external" size={14} /></Button>}
          />
          <div className="flex items-end gap-3 h-48">
            {monthlyRevenue.map(m => (
              <div key={m.month} className="flex-1 flex flex-col items-center gap-2">
                <div className="flex-1 w-full flex items-end">
                  <div
                    className="w-full rounded-t-xl bg-hero"
                    style={{ height: `${(m.value / maxRevenue) * 100}%` }}
                    title={formatCurrency(m.value)}
                  />
                </div>
                <div className="text-xs text-text-muted">{m.month}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Recent activity" subtitle="Last 24 hours" />
          <ul className="space-y-3">
            {recentActivity.map(a => (
              <li key={a.id} className="flex gap-3">
                <div className="h-8 w-8 shrink-0 rounded-full bg-chip text-navy flex items-center justify-center">
                  <Icon name={ICONS_BY_TYPE[a.type] || 'info'} size={14} />
                </div>
                <div className="text-sm">
                  <div className="text-text-slate">{a.label}</div>
                  <div className="text-xs text-text-muted">{a.actor} · {formatDateTime(a.at)}</div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}

const ICONS_BY_TYPE = {
  booking_sync: 'refresh',
  flag_created: 'flag',
  ledger_added: 'book',
  payout_approved: 'wallet',
  owner_updated: 'users',
  fuel_setting: 'spark',
}
