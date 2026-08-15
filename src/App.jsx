import { Routes, Route, Navigate } from 'react-router-dom'
import AdminLayout from './layouts/AdminLayout.jsx'
import AuthLayout from './layouts/AuthLayout.jsx'
import ProtectedRoute from './components/auth/ProtectedRoute.jsx'

import LoginPage from './app/login/LoginPage.jsx'
import DashboardPage from './app/dashboard/DashboardPage.jsx'
import OwnersListPage from './app/owners/OwnersListPage.jsx'
import OwnerDetailPage from './app/owners/OwnerDetailPage.jsx'
import YachtsListPage from './app/yachts/YachtsListPage.jsx'
import YachtDetailPage from './app/yachts/YachtDetailPage.jsx'
import MatchingToolPage from './app/yachts/MatchingToolPage.jsx'
import BookingsListPage from './app/bookings/BookingsListPage.jsx'
import BookingDetailPage from './app/bookings/BookingDetailPage.jsx'
import FinanceLayout from './app/finance/FinanceLayout.jsx'
import RulesTab from './app/finance/rules/RulesTab.jsx'
import FuelTab from './app/finance/fuel/FuelTab.jsx'
import TourPricingTab from './app/finance/tour-pricing/TourPricingTab.jsx'
import RecomputeTab from './app/finance/recompute/RecomputeTab.jsx'
import FlagsListPage from './app/flags/FlagsListPage.jsx'
import FlagDetailPage from './app/flags/FlagDetailPage.jsx'
import LedgerLayout from './app/ledger/LedgerLayout.jsx'
import LedgerEntriesTab from './app/ledger/entries/LedgerEntriesTab.jsx'
import SnapshotSearchTab from './app/ledger/snapshots/SnapshotSearchTab.jsx'
import SnapshotPage from './app/ledger/snapshots/SnapshotPage.jsx'
import PayoutsListPage from './app/payouts/PayoutsListPage.jsx'
import PayoutDetailPage from './app/payouts/PayoutDetailPage.jsx'
import ReportsOwnerPickerPage from './app/reports/ReportsOwnerPickerPage.jsx'
import ReportsOwnerLayout, { ReportsIndexRedirect } from './app/reports/ReportsOwnerLayout.jsx'
import EarningsTab from './app/reports/tabs/EarningsTab.jsx'
import BookingRevenueTab from './app/reports/tabs/BookingRevenueTab.jsx'
import YachtPerformanceTab from './app/reports/tabs/YachtPerformanceTab.jsx'
import FuelCostTab from './app/reports/tabs/FuelCostTab.jsx'
import MonthlySummaryTab from './app/reports/tabs/MonthlySummaryTab.jsx'
import SourceComparisonTab from './app/reports/tabs/SourceComparisonTab.jsx'
import ReportLedgerTab from './app/reports/tabs/ReportLedgerTab.jsx'
import ComingSoonPage from './app/_stub/ComingSoonPage.jsx'

function App() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AdminLayout />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />

        <Route path="/owners" element={<OwnersListPage />} />
        <Route path="/owners/:ownerId" element={<OwnerDetailPage />} />

        <Route path="/yachts" element={<YachtsListPage />} />
        <Route path="/yachts/matching" element={<MatchingToolPage />} />
        <Route path="/yachts/:yachtId" element={<YachtDetailPage />} />

        <Route path="/bookings" element={<BookingsListPage />} />
        <Route path="/bookings/:source/:bookingId" element={<BookingDetailPage />} />

        {/* Finance sections are real URLs so they deep-link and survive refresh. */}
        <Route path="/finance" element={<FinanceLayout />}>
          <Route index element={<Navigate to="/finance/rules" replace />} />
          <Route path="rules" element={<RulesTab />} />
          <Route path="fuel" element={<FuelTab />} />
          <Route path="tour-pricing" element={<TourPricingTab />} />
          <Route path="recompute" element={<RecomputeTab />} />
        </Route>

        <Route path="/flags" element={<FlagsListPage />} />
        <Route path="/flags/:flagId" element={<FlagDetailPage />} />

        {/* Ledger sections are real URLs so they deep-link and survive refresh. */}
        <Route path="/ledger" element={<LedgerLayout />}>
          <Route index element={<Navigate to="/ledger/entries" replace />} />
          <Route path="entries" element={<LedgerEntriesTab />} />
          <Route path="snapshots" element={<SnapshotSearchTab />} />
          <Route path="snapshots/:bookingId" element={<SnapshotPage />} />
        </Route>

        <Route path="/payouts" element={<PayoutsListPage />} />
        <Route path="/payouts/:batchId" element={<PayoutDetailPage />} />
        {/* Reports open on an owner picker, then run scoped to that owner.
            Each section is a real URL so a filtered report is a shareable link;
            the filter query string is carried between tabs by the layout. */}
        <Route path="/reports" element={<ReportsOwnerPickerPage />} />
        <Route path="/reports/:ownerId" element={<ReportsOwnerLayout />}>
          <Route index element={<ReportsIndexRedirect />} />
          <Route path="earnings" element={<EarningsTab />} />
          <Route path="bookings" element={<BookingRevenueTab />} />
          <Route path="yachts" element={<YachtPerformanceTab />} />
          <Route path="fuel" element={<FuelCostTab />} />
          <Route path="monthly" element={<MonthlySummaryTab />} />
          <Route path="sources" element={<SourceComparisonTab />} />
          <Route path="ledger" element={<ReportLedgerTab />} />
        </Route>

        <Route path="/settings" element={<ComingSoonPage title="Settings" />} />
        <Route path="/audit-logs" element={<ComingSoonPage title="Audit Logs" />} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App
