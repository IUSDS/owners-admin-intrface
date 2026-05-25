import Icon from './Icon.jsx'

export default function StatCard({ label, value, delta, icon, hero = false }) {
  if (hero) {
    return (
      <div className="rounded-2xl p-5 bg-hero text-white shadow-elev">
        <div className="flex items-center justify-between text-white/80 text-sm">
          <span>{label}</span>
          {icon && <Icon name={icon} size={18} />}
        </div>
        <div className="mt-3 text-3xl font-bold">{value}</div>
        {delta && <div className="mt-1 text-xs text-white/80">{delta}</div>}
      </div>
    )
  }

  return (
    <div className="rounded-2xl p-5 bg-white shadow-card border-lift">
      <div className="flex items-center justify-between text-text-muted text-sm">
        <span>{label}</span>
        {icon && (
          <span className="h-8 w-8 rounded-full bg-chip text-navy flex items-center justify-center">
            <Icon name={icon} size={16} />
          </span>
        )}
      </div>
      <div className="mt-3 text-2xl font-bold text-navy">{value}</div>
      {delta && <div className="mt-1 text-xs text-text-muted">{delta}</div>}
    </div>
  )
}
