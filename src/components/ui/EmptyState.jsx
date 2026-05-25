import Icon from './Icon.jsx'

export default function EmptyState({ icon = 'info', title, hint, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="h-14 w-14 rounded-full bg-chip text-navy flex items-center justify-center mb-3">
        <Icon name={icon} size={26} />
      </div>
      <h3 className="text-navy font-semibold">{title}</h3>
      {hint && <p className="text-text-muted text-sm mt-1 max-w-sm">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
