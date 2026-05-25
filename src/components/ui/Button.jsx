const VARIANTS = {
  primary: 'bg-navy-btn text-white hover:opacity-90 active:opacity-100',
  secondary: 'bg-white text-navy border border-navy/30 hover:border-navy hover:bg-chip',
  ghost: 'text-navy hover:bg-chip',
  danger: 'bg-status-offline text-white hover:opacity-90',
  hero: 'bg-hero text-white hover:opacity-90',
}

const SIZES = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-5 text-sm',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}) {
  return (
    <button
      className={[
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none',
        VARIANTS[variant],
        SIZES[size],
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </button>
  )
}
