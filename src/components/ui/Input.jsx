export function Input({ label, className = '', ...props }) {
  return (
    <label className="block">
      {label && <span className="block text-xs font-medium text-text-muted mb-1">{label}</span>}
      <input
        className={[
          'w-full h-10 px-3 rounded-xl bg-white border border-divider-blue text-sm text-text-slate placeholder:text-text-placeholder',
          'focus:outline-none focus:border-border-blue',
          className,
        ].join(' ')}
        {...props}
      />
    </label>
  )
}

export function Select({ label, children, className = '', ...props }) {
  return (
    <label className="block">
      {label && <span className="block text-xs font-medium text-text-muted mb-1">{label}</span>}
      <select
        className={[
          'w-full h-10 px-3 rounded-xl bg-white border border-divider-blue text-sm text-text-slate',
          'focus:outline-none focus:border-border-blue',
          className,
        ].join(' ')}
        {...props}
      >
        {children}
      </select>
    </label>
  )
}

export function Textarea({ label, className = '', ...props }) {
  return (
    <label className="block">
      {label && <span className="block text-xs font-medium text-text-muted mb-1">{label}</span>}
      <textarea
        className={[
          'w-full min-h-24 px-3 py-2 rounded-xl bg-white border border-divider-blue text-sm text-text-slate placeholder:text-text-placeholder',
          'focus:outline-none focus:border-border-blue',
          className,
        ].join(' ')}
        {...props}
      />
    </label>
  )
}
