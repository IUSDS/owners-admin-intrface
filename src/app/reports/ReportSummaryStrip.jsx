/**
 * The tile strip above every report.
 *
 * Four of the seven reports send **no money at all** in their `summary` block —
 * yacht-performance, monthly-summary and kc-vs-kyc return only counts. Their
 * tabs therefore sum the rows themselves, and the distinction has to reach the
 * screen: a tile whose number the server sent is stated plainly, a tile summed
 * from the loaded rows says so in its hint.
 *
 * `tone` is how that reads visually — `derived` tiles are quieter than the
 * server's own figures, so the eye lands on the authoritative number first.
 */
import { Card } from '../../components/ui/Card.jsx'
import Icon from '../../components/ui/Icon.jsx'

const COLUMNS = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-2 lg:grid-cols-3',
  4: 'sm:grid-cols-2 lg:grid-cols-4',
  5: 'sm:grid-cols-2 lg:grid-cols-5',
  6: 'sm:grid-cols-3 lg:grid-cols-6',
}

const TONE = {
  hero: 'text-2xl font-bold text-navy',
  default: 'text-xl font-bold text-navy',
  derived: 'text-xl font-semibold text-text-slate',
  muted: 'text-xl font-semibold text-text-muted',
}

export function Tile({ label, value, hint, tone = 'default', icon, warn = false }) {
  return (
    <Card className="!p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[11px] uppercase tracking-wide text-text-muted leading-tight">{label}</div>
        {icon && <Icon name={icon} size={14} className="shrink-0 text-text-muted mt-0.5" />}
      </div>
      <div className={`mt-1.5 tabular-nums break-words ${TONE[tone] || TONE.default}`}>{value}</div>
      {hint && (
        <div
          className={`text-[11px] mt-1 leading-snug ${warn ? 'text-status-trip' : 'text-text-muted'}`}
        >
          {warn && <Icon name="warning" size={11} className="inline-block mr-1 -mt-0.5" />}
          {hint}
        </div>
      )}
    </Card>
  )
}

export default function ReportSummaryStrip({ tiles = [], loading = false, columns }) {
  const count = columns ?? Math.min(6, Math.max(2, tiles.length))
  const grid = `grid grid-cols-2 ${COLUMNS[count] || COLUMNS[4]} gap-3 mb-5`

  if (loading) {
    return (
      <div className={grid}>
        {Array.from({ length: count }, (_, i) => (
          <Card key={i} className="!p-4">
            <div className="h-3 w-20 rounded bg-chip mb-3" />
            <div className="h-6 w-24 rounded bg-chip" />
          </Card>
        ))}
      </div>
    )
  }

  if (tiles.length === 0) return null

  return (
    <div className={grid}>
      {tiles.map((t) => (
        <Tile key={t.label} {...t} />
      ))}
    </div>
  )
}
