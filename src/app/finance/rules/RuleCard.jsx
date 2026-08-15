/**
 * One financial rule, as its own card.
 *
 * A table row would flatten these into a list of settings; the brief is that
 * each rule is independently load-bearing, so each gets its own surface with
 * its value at display scale.
 */
import { Card } from '../../../components/ui/Card.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import Button from '../../../components/ui/Button.jsx'
import Icon from '../../../components/ui/Icon.jsx'
import { formatRuleValue } from '../../../lib/money.js'
import { formatDateTime } from '../../../lib/format.js'
import { describeRule } from './ruleRegistry.js'

export default function RuleCard({ rule, onEdit }) {
  const meta = describeRule(rule.key)
  const inactive = !rule.isActive

  return (
    <Card
      className={[
        '!p-4 flex flex-col gap-3 transition-shadow hover:shadow-elev',
        inactive ? 'opacity-75' : '',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-semibold text-navy truncate">{meta.label}</div>
          <code className="block text-[11px] text-text-muted font-mono truncate mt-0.5">
            {rule.key}
          </code>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <Badge variant={rule.type === 'percentage' ? 'info' : 'default'}>
            {rule.type === 'percentage' ? 'Percent' : rule.type === 'fixed' ? 'Fixed' : rule.type}
          </Badge>
          {meta.risk === 'high' && !inactive && (
            <Badge variant="warn">
              <Icon name="warning" size={11} /> High impact
            </Badge>
          )}
        </div>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div
          className={[
            'text-3xl font-bold tabular-nums',
            inactive ? 'text-text-placeholder line-through' : 'text-navy',
          ].join(' ')}
        >
          {formatRuleValue(rule.value, rule.type)}
        </div>
        {inactive && (
          <Badge variant="muted">
            <Icon name="close" size={11} /> Inactive
          </Badge>
        )}
      </div>

      {meta.description && (
        <p className="text-xs text-text-slate leading-relaxed">{meta.description}</p>
      )}

      {!meta.known && (
        <p className="text-[11px] text-text-muted flex items-start gap-1.5">
          <Icon name="info" size={12} className="shrink-0 mt-0.5" />
          Not catalogued in the admin UI — editable, but its effect on the calculation
          isn&rsquo;t documented here.
        </p>
      )}

      <div className="flex items-center justify-between gap-2 pt-1 mt-auto border-t border-divider-blue/40">
        <span className="text-[11px] text-text-muted truncate">
          {rule.updatedAt ? `Updated ${formatDateTime(rule.updatedAt)}` : 'Never updated'}
        </span>
        <Button size="sm" variant="ghost" onClick={() => onEdit(rule)}>
          <Icon name="edit" size={14} /> Edit
        </Button>
      </div>
    </Card>
  )
}
