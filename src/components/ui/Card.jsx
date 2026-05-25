export function Card({ className = '', children, tinted = false, lifted = false }) {
  return (
    <div
      className={[
        'rounded-2xl p-5 shadow-card',
        tinted ? 'bg-card-tint' : 'bg-white',
        lifted ? 'border-lift' : 'border border-divider-blue/40',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  )
}

export function CardHeader({ title, action, subtitle }) {
  return (
    <div className="flex items-start justify-between mb-4">
      <div>
        <h3 className="text-navy font-semibold">{title}</h3>
        {subtitle && <p className="text-text-muted text-xs mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
