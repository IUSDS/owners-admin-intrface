/**
 * Ledger shell — routed sections for the expense ledger and finance snapshots.
 *
 * Two sections because they are two jobs: "show me every money movement" and
 * "explain this one booking". Sections are real URLs (not local tab state) so
 * they deep-link, survive a refresh, and behave under the back button.
 */
import { Outlet, useLocation } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import TabNav from '../../components/ui/TabNav.jsx'

const TABS = [
  { to: '/ledger/entries', label: 'Ledger Entries' },
  { to: '/ledger/snapshots', label: 'Snapshots' },
]

export default function LedgerLayout() {
  const { pathname } = useLocation()
  const onSnapshots = pathname.startsWith('/ledger/snapshots')

  return (
    <div>
      <PageHeader
        title="Ledger"
        subtitle={
          onSnapshots
            ? 'The saved finance calculation for a booking, and what changed since the last recompute.'
            : 'Every charge and credit recorded against a booking — the money history behind each payout.'
        }
      />

      <TabNav tabs={TABS} ariaLabel="Ledger sections" />

      <div className="mt-5">
        <Outlet />
      </div>
    </div>
  )
}
