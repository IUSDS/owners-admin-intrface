/**
 * Finance shell — routed tabs, the live configuration strip, and the global
 * recompute entry point.
 *
 * Sections are real URLs (not local tab state) so they are deep-linkable,
 * refresh-safe and correct under the browser back button.
 */
import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader.jsx'
import TabNav from '../../components/ui/TabNav.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import LiveConfigStrip from './LiveConfigStrip.jsx'
import RecomputeDialog from './recompute/RecomputeDialog.jsx'
import { useFinanceConfig } from '../../context/FinanceConfigContext.jsx'

const TABS = [
  { to: '/finance/rules', label: 'Core Rules' },
  { to: '/finance/fuel', label: 'Fuel Pricing' },
  { to: '/finance/tour-pricing', label: 'Tour Pricing' },
  { to: '/finance/recompute', label: 'Recompute' },
]

export default function FinanceLayout() {
  const { error, invalidate } = useFinanceConfig()
  const [recomputeOpen, setRecomputeOpen] = useState(false)

  return (
    <div>
      <PageHeader
        title="Finance"
        subtitle="The rules, pricing and fuel costs every booking payout is calculated from."
        actions={
          <>
            <Button variant="secondary" onClick={invalidate}>
              <Icon name="refresh" size={16} /> Refresh
            </Button>
            <Button variant="primary" onClick={() => setRecomputeOpen(true)}>
              <Icon name="refresh" size={16} /> Recompute all
            </Button>
          </>
        }
      />

      <LiveConfigStrip />

      <TabNav tabs={TABS} ariaLabel="Finance sections" />

      <div className="mt-5">
        {error ? (
          <EmptyState
            icon="warning"
            title="Couldn’t load financial rules"
            hint={error}
            action={
              <Button variant="primary" onClick={invalidate}>
                <Icon name="refresh" size={16} /> Try again
              </Button>
            }
          />
        ) : (
          <Outlet />
        )}
      </div>

      <RecomputeDialog
        open={recomputeOpen}
        onClose={() => setRecomputeOpen(false)}
        scope="all"
      />
    </div>
  )
}
