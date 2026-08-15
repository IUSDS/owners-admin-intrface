/**
 * /reports/:ownerId/earnings — GET /admin/reports/owner-earnings.
 *
 * The outcome framing of the shared booking report: what the owner took home
 * over the selected window, and where the rest of the revenue went.
 */
import { useOutletContext } from 'react-router-dom'
import BookingReportTab from './BookingReportTab.jsx'

export default function EarningsTab() {
  const { owner } = useOutletContext()
  return <BookingReportTab reportKey="ownerEarnings" variant="earnings" ownerName={owner?.name} />
}
