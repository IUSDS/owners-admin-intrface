/**
 * /reports/:ownerId/bookings — GET /admin/reports/booking-revenue.
 *
 * The breakdown framing of the shared booking report: every charge, deduction
 * and reimbursement exposed as its own column, so a disputed booking can be
 * reconstructed without opening the snapshot.
 */
import { useOutletContext } from 'react-router-dom'
import BookingReportTab from './BookingReportTab.jsx'

export default function BookingRevenueTab() {
  const { owner } = useOutletContext()
  return <BookingReportTab reportKey="bookingRevenue" variant="revenue" ownerName={owner?.name} />
}
