/**
 * The payout status chip.
 *
 * Status is carried by three signals at once — icon, word and tone — because a
 * finance admin reading a list of forty batches must be able to tell "approved"
 * from "paid" without relying on hue. The word is never dropped at small sizes.
 */
import Badge from '../../components/ui/Badge.jsx'
import Icon from '../../components/ui/Icon.jsx'
import { statusMeta } from './payoutStatus.js'

export default function PayoutStatusChip({ status, className = '' }) {
  const meta = statusMeta(status)
  return (
    <Badge variant={meta.tone} className={className}>
      <Icon name={meta.icon} size={12} />
      {meta.label}
    </Badge>
  )
}
