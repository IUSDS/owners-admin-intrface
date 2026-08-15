/**
 * Shared ledger row presentation — used by the table, the mobile cards, the
 * entry modal and the booking detail page, so a row reads identically wherever
 * it appears.
 *
 * Every state carries an icon *and* a word. Colour is never the only signal.
 */
import Badge from '../../../components/ui/Badge.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import { formatMoneyDelta } from '../../../lib/money.js'
import { signedAmount } from './categories.js'

/** system = written by the recompute engine · admin = typed by a person. */
export function SourceChip({ source }) {
  const system = source === 'system'
  return (
    <Badge variant={system ? 'muted' : 'info'}>
      <Icon name={system ? 'settings' : 'users'} size={10} />
      {system ? 'system' : 'admin'}
    </Badge>
  )
}

export function StatusChip({ status }) {
  if (status === 'voided') {
    return (
      <Badge variant="muted">
        <Icon name="close" size={10} /> voided
      </Badge>
    )
  }
  return <Badge variant="success">active</Badge>
}

/**
 * The amount, signed by its effect on the owner.
 *
 * Debits reduce what the owner is owed, credits increase it — so a debit reads
 * "−$20.00" rather than being stamped with a red "debit" badge. Across a full
 * organisation ledger, where nearly every row is a debit, badge-per-row paints
 * the page alarm-red and stops meaning anything.
 */
export function EntryAmount({ entry, className = '' }) {
  const credit = entry.entryType === 'credit'
  const voided = entry.status === 'voided'

  return (
    <span
      className={[
        'inline-flex items-center gap-1 tabular-nums font-semibold',
        voided ? 'text-text-placeholder line-through' : credit ? 'text-status-available' : 'text-text-slate',
        className,
      ].join(' ')}
    >
      {formatMoneyDelta(signedAmount(entry))}
      <span className="sr-only">
        {` (${entry.entryType || 'debit'}${voided ? ', voided' : ''})`}
      </span>
    </span>
  )
}

/** The free-text category, shown verbatim. */
export function CategoryChip({ category }) {
  return <Badge variant="default">{category || '—'}</Badge>
}
