/**
 * Fuel Pricing.
 *
 * The active price comes from the shared finance config (GET /financial-rules/
 * returns it alongside the rules); history is fetched here. After a PUT the
 * server returns only an id, so we invalidate the config rather than trusting a
 * locally-patched value.
 */
import { useCallback, useState } from 'react'
import { Card, CardHeader } from '../../../components/ui/Card.jsx'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import EmptyState from '../../../components/ui/EmptyState.jsx'
import { useToast } from '../../../components/ui/Toast.jsx'
import useAsync from '../../../hooks/useAsync.js'
import { useFinanceConfig } from '../../../context/FinanceConfigContext.jsx'
import { listFuelHistory } from '../../../api/finance.js'
import StalenessBanner from '../StalenessBanner.jsx'
import FuelHeroCard from './FuelHeroCard.jsx'
import FuelHistoryTimeline from './FuelHistoryTimeline.jsx'
import FuelEditModal from './FuelEditModal.jsx'
import { formatMoney } from '../../../lib/money.js'

export default function FuelTab() {
  const { fuelSettings, loading, invalidate } = useFinanceConfig()
  const toast = useToast()
  const [editing, setEditing] = useState(null) // null | 'update' | 'create'

  const fetchHistory = useCallback(() => listFuelHistory(), [])
  const { data: history, loading: historyLoading, error: historyError, reload } = useAsync(
    fetchHistory,
    []
  )

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-text-muted">
        <Icon name="refresh" size={18} className="animate-spin" />
        <span>Loading fuel settings…</span>
      </div>
    )
  }

  function handleSaved(payload) {
    setEditing(null)
    invalidate()
    reload()
    toast.success(
      'Fuel price updated',
      `Now ${formatMoney(payload.pricePerGallon)} per ${payload.unit}. Existing bookings keep their current fuel cost until you recompute.`
    )
  }

  // Fresh environment: no fuel setting exists at all. The initialise path is the
  // only place POST /fuel-settings is reachable, so it can't conflict with an
  // existing record.
  if (!fuelSettings) {
    return (
      <>
        <Card>
          <EmptyState
            icon="warning"
            title="Fuel pricing isn’t configured"
            hint="Every booking’s fuel cost is calculated from this price. Until it exists, fuel is treated as zero."
            action={
              <Button variant="primary" onClick={() => setEditing('create')}>
                <Icon name="plus" size={16} /> Initialise fuel pricing
              </Button>
            }
          />
        </Card>
        {editing && (
          <FuelEditModal
            fuel={null}
            mode="create"
            onClose={() => setEditing(null)}
            onSaved={handleSaved}
          />
        )}
      </>
    )
  }

  return (
    <div>
      <StalenessBanner className="mb-4" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <div className="lg:col-span-1">
          <FuelHeroCard
            fuel={fuelSettings}
            latestHistory={history?.[0]}
            onEdit={() => setEditing('update')}
          />
        </div>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Price history"
            subtitle="Every change, with who made it and how much it moved."
            action={
              <Button size="sm" variant="ghost" onClick={reload} disabled={historyLoading}>
                <Icon
                  name="refresh"
                  size={14}
                  className={historyLoading ? 'animate-spin' : ''}
                />
                Refresh
              </Button>
            }
          />

          {historyError ? (
            <EmptyState
              icon="warning"
              title="Couldn’t load price history"
              hint={historyError}
              action={
                <Button variant="primary" size="sm" onClick={reload}>
                  <Icon name="refresh" size={14} /> Try again
                </Button>
              }
            />
          ) : historyLoading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-text-muted">
              <Icon name="refresh" size={16} className="animate-spin" />
              <span className="text-sm">Loading history…</span>
            </div>
          ) : (
            <FuelHistoryTimeline history={history} />
          )}
        </Card>
      </div>

      {editing && (
        <FuelEditModal
          fuel={fuelSettings}
          mode="update"
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  )
}
