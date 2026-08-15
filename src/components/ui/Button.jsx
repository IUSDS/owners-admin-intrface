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

/**
 * `disabledReason` — a blocked action that stays discoverable.
 *
 * The plain `disabled` attribute removes a control from the tab order, so a
 * keyboard or screen-reader user can never reach it to find out why it is
 * blocked. Where the reason matters (the payout lifecycle blocks most actions
 * most of the time), pass `disabledReason` instead: the button stays focusable
 * and announces the explanation, but does not activate.
 *
 * Pass `disabledReasonId` when the reason text is also rendered on screen, so
 * the two point at the same node instead of duplicating the sentence.
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  disabledReason = '',
  disabledReasonId,
  onClick,
  ...props
}) {
  const softDisabled = Boolean(disabledReason)

  return (
    <button
      aria-disabled={softDisabled || undefined}
      aria-describedby={softDisabled ? disabledReasonId : undefined}
      title={softDisabled && !disabledReasonId ? disabledReason : undefined}
      onClick={softDisabled ? (e) => e.preventDefault() : onClick}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors',
        'disabled:opacity-50 disabled:pointer-events-none',
        'aria-disabled:opacity-50 aria-disabled:cursor-not-allowed',
        VARIANTS[variant],
        SIZES[size],
        className,
      ].join(' ')}
      {...props}
    >
      {children}
      {softDisabled && !disabledReasonId && <span className="sr-only"> — {disabledReason}</span>}
    </button>
  )
}
