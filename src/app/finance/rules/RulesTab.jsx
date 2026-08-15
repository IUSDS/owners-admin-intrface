/**
 * Core Rules — the pillars of every payout calculation.
 *
 * Cards, not table rows, and ordered along the money pipeline rather than
 * alphabetically, so the configuration reads as the calculation it drives.
 */
import { useMemo, useState } from 'react'
import { Card } from '../../../components/ui/Card.jsx'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import EmptyState from '../../../components/ui/EmptyState.jsx'
import { useToast } from '../../../components/ui/Toast.jsx'
import { useFinanceConfig } from '../../../context/FinanceConfigContext.jsx'
import StalenessBanner from '../StalenessBanner.jsx'
import CalculationExplainer from './CalculationExplainer.jsx'
import RuleCard from './RuleCard.jsx'
import RuleEditModal from './RuleEditModal.jsx'
import RuleCreateModal from './RuleCreateModal.jsx'
import { groupRules } from './ruleRegistry.js'
import { formatRuleValue } from '../../../lib/money.js'

export default function RulesTab() {
  const { rules, loading, invalidate } = useFinanceConfig()
  const toast = useToast()

  const [editing, setEditing] = useState(null)
  const [creating, setCreating] = useState(false)

  const groups = useMemo(() => groupRules(rules), [rules])
  const inactiveCount = rules.filter((r) => !r.isActive).length

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-text-muted">
        <Icon name="refresh" size={18} className="animate-spin" />
        <span>Loading financial rules…</span>
      </div>
    )
  }

  return (
    <div>
      <StalenessBanner className="mb-4" />

      <CalculationExplainer rules={rules} />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="text-sm text-text-muted">
          <span className="font-semibold text-text-slate">{rules.length}</span> rule
          {rules.length === 1 ? '' : 's'} configured
          {inactiveCount > 0 && (
            <>
              {' · '}
              <span className="text-status-trip font-medium">{inactiveCount} inactive</span>
            </>
          )}
        </div>
        <Button variant="primary" onClick={() => setCreating(true)}>
          <Icon name="plus" size={16} /> Add rule
        </Button>
      </div>

      {rules.length === 0 ? (
        <Card>
          <EmptyState
            icon="dollar"
            title="No financial rules configured"
            hint="Nothing will calculate correctly until the core rules exist. Add them from the catalog to get started."
            action={
              <Button variant="primary" onClick={() => setCreating(true)}>
                <Icon name="plus" size={16} /> Add rules
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.id}>
              <div className="mb-2.5">
                <h2 className="text-sm font-semibold text-navy">{g.title}</h2>
                <p className="text-xs text-text-muted">{g.hint}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {g.rules.map((r) => (
                  <RuleCard key={r.key} rule={r} onEdit={setEditing} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {editing && (
        <RuleEditModal
          rule={editing}
          rules={rules}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setEditing(null)
            invalidate()
            toast.success(
              `${saved.key} updated`,
              `Now ${formatRuleValue(saved.value, saved.type)}${
                saved.isActive ? '' : ' · inactive'
              }. Existing bookings keep their current figures until you recompute.`
            )
          }}
        />
      )}

      {creating && (
        <RuleCreateModal
          existingRules={rules}
          onClose={() => setCreating(false)}
          onCreated={(res) => {
            invalidate()
            toast.success(
              `${res.created.length} rule${res.created.length === 1 ? '' : 's'} created`,
              res.errors.length ? `${res.errors.length} could not be created.` : undefined
            )
          }}
          onEditExisting={(key) => {
            setCreating(false)
            const target = rules.find((r) => r.key === key)
            if (target) setEditing(target)
          }}
        />
      )}
    </div>
  )
}
