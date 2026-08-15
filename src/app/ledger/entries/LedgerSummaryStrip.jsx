/**
 * Ledger totals.
 *
 * `totalEntries` and `totalChargeableCost` are the *server's* figures for the
 * whole filtered set (confirmed — they describe every page, not just the one
 * loaded), and are shown as given; whether they exclude voided rows specifically
 * is still unconfirmed (plan Q17), so recomputing them here would be inventing
 * an answer. The derived tiles (debit/credit split, active/voided split) are
 * counted from the current page only — the list now paginates server-side, so
 * these are explicitly labelled "on this page" rather than implied org-wide.
 */
import { Card } from '../../../components/ui/Card.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import { formatMoney } from '../../../lib/money.js'

function Tile({ label, value, hint, tone = 'default' }) {
  return (
    <Card className="!p-4">
      <div className="text-[11px] uppercase tracking-wide text-text-muted mb-1.5">{label}</div>
      <div
        className={[
          'text-xl font-bold tabular-nums',
          tone === 'muted' ? 'text-text-slate' : 'text-navy',
        ].join(' ')}
      >
        {value}
      </div>
      {hint && <div className="text-[11px] text-text-muted mt-1">{hint}</div>}
    </Card>
  )
}

export default function LedgerSummaryStrip({ list, loading, filtered = false }) {
  const entries = list?.entries ?? []

  const debits = entries.filter((e) => e.entryType !== 'credit' && e.status !== 'voided').length
  const credits = entries.filter((e) => e.entryType === 'credit' && e.status !== 'voided').length
  const voided = entries.filter((e) => e.status === 'voided').length
  const active = entries.length - voided

  const scope = filtered ? 'across the current filter' : 'across all entries'
  const totalPages = list?.totalPages ?? 1

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="!p-4">
            <div className="h-3 w-20 rounded bg-chip mb-3" />
            <div className="h-6 w-24 rounded bg-chip" />
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
      <Tile label="Total entries" value={list?.totalEntries ?? 0} hint={`Reported by the server ${scope}`} />
      <Tile
        label="Total chargeable"
        value={formatMoney(list?.totalChargeableCost)}
        hint={`Server total ${scope}`}
      />
      <Tile
        label="Debits / credits"
        value={
          <span className="inline-flex items-center gap-2">
            {debits}
            <span className="text-text-placeholder font-normal">/</span>
            <span className="text-status-available">{credits}</span>
          </span>
        }
        hint={totalPages > 1 ? 'Active rows on this page' : 'Active rows'}
        tone="muted"
      />
      <Tile
        label="Active / voided"
        value={
          <span className="inline-flex items-center gap-2">
            {active}
            <span className="text-text-placeholder font-normal">/</span>
            <span className="text-text-muted">{voided}</span>
          </span>
        }
        hint={
          voided > 0 ? (
            <span className="inline-flex items-center gap-1">
              <Icon name="info" size={11} /> Voided rows stay for history
            </span>
          ) : totalPages > 1 ? (
            'Rows on this page'
          ) : (
            'Rows loaded here'
          )
        }
        tone="muted"
      />
    </div>
  )
}
