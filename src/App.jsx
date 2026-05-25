import { Routes, Route, Navigate } from 'react-router-dom'
import AdminLayout from './layouts/AdminLayout.jsx'
import AuthLayout from './layouts/AuthLayout.jsx'

import LoginPage from './app/login/LoginPage.jsx'
import DashboardPage from './app/dashboard/DashboardPage.jsx'
import OwnersListPage from './app/owners/OwnersListPage.jsx'
import OwnerDetailPage from './app/owners/OwnerDetailPage.jsx'
import YachtsListPage from './app/yachts/YachtsListPage.jsx'
import YachtDetailPage from './app/yachts/YachtDetailPage.jsx'
import MatchingToolPage from './app/yachts/MatchingToolPage.jsx'
import BookingsListPage from './app/bookings/BookingsListPage.jsx'
import BookingDetailPage from './app/bookings/BookingDetailPage.jsx'
import FinancePage from './app/finance/FinancePage.jsx'
import FlagsListPage from './app/flags/FlagsListPage.jsx'
import FlagDetailPage from './app/flags/FlagDetailPage.jsx'
import ComingSoonPage from './app/_stub/ComingSoonPage.jsx'

function App() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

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

        <Route path="/finance" element={<FinancePage />} />

        <Route path="/flags" element={<FlagsListPage />} />
        <Route path="/flags/:flagId" element={<FlagDetailPage />} />

        <Route path="/ledger" element={<ComingSoonPage title="Ledger" />} />
        <Route path="/payouts" element={<ComingSoonPage title="Payouts" />} />
        <Route path="/reports" element={<ComingSoonPage title="Reports" />} />
        <Route path="/settings" element={<ComingSoonPage title="Settings" />} />
        <Route path="/audit-logs" element={<ComingSoonPage title="Audit Logs" />} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  )
}

export default App
