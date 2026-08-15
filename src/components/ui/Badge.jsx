const STYLES = {
  default: 'bg-chip text-navy',
  success: 'bg-status-available/15 text-status-available',
  warn: 'bg-status-trip/15 text-status-trip',
  danger: 'bg-status-offline/15 text-status-offline',
  info: 'bg-card-tint text-navy',
  muted: 'bg-avatar-bg text-text-muted',
}

// eslint-disable-next-line react-refresh/only-export-components
export const STATUS_VARIANT = {
  AVAILABLE: 'success',
  ON_TRIP: 'warn',
  OFFLINE: 'danger',
  ACTIVE: 'success',
  INACTIVE: 'muted',
  DELETED: 'muted',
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
  // Booking statuses
  COMPLETED: 'success',
  CONFIRMED: 'success',
  BOOKED: 'info',
  PENDING: 'warn',
  NO_SHOW: 'muted',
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
