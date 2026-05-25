const STYLES = {
  default: 'bg-chip text-navy',
  success: 'bg-status-available/15 text-status-available',
  warn: 'bg-status-trip/15 text-status-trip',
  danger: 'bg-status-offline/15 text-status-offline',
  info: 'bg-card-tint text-navy',
  muted: 'bg-avatar-bg text-text-muted',
}

export const STATUS_VARIANT = {
  AVAILABLE: 'success',
  ON_TRIP: 'warn',
  OFFLINE: 'danger',
  ACTIVE: 'success',
  PAID: 'success',
  APPROVED: 'success',
  RESOLVED: 'success',
  OPEN: 'danger',
  REOPENED: 'danger',
  IN_REVIEW: 'warn',
  PENDING_REVIEW: 'warn',
  DRAFT: 'muted',
  IGNORED: 'muted',
  CANCELLED: 'muted',
  KYC: 'info',
  KC: 'warn',
}

export default function Badge({ children, variant = 'default', className = '' }) {
  const cls = STYLES[variant] || STYLES.default
  return (
    <span
      className={[
        'inline-flex items-center gap-1 px-2.5 h-6 rounded-full text-[11px] font-semibold uppercase tracking-wide',
        cls,
        className,
      ].join(' ')}
    >
      {children}
    </span>
  )
}
