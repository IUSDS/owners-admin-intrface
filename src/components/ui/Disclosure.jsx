/**
 * Collapsible section.
 *
 * The snapshot payload carries ~160 fields of which ~18 matter, so the rest has
 * to be one keystroke away rather than on screen. A native <details> can't be
 * styled to match the card language here, so this is the explicit
 * button + aria-expanded/aria-controls pairing.
 */
import { useId, useState } from 'react'
import Icon from './Icon.jsx'

export default function Disclosure({
  title,
  subtitle,
  /** Rendered on the right of the summary row (counts, badges). */
  meta,
  defaultOpen = false,
  icon,
  children,
  className = '',
}) {
  const [open, setOpen] = useState(defaultOpen)
  const panelId = useId()
  const buttonId = useId()

  return (
    <div
      className={[
        'rounded-2xl border border-divider-blue/40 bg-white shadow-card overflow-hidden',
        className,
      ].join(' ')}
    >
      <h3>
        <button
          type="button"
          id={buttonId}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="w-full flex items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-chip/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-border-blue/50"
        >
          <Icon
            name="chevronRight"
            size={18}
            className={`shrink-0 text-text-muted transition-transform duration-150 ${
              open ? 'rotate-90' : ''
            }`}
          />
          {icon && <Icon name={icon} size={16} className="shrink-0 text-text-muted" />}
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-navy">{title}</span>
            {subtitle && <span className="block text-xs text-text-muted mt-0.5">{subtitle}</span>}
          </span>
          {meta && <span className="shrink-0">{meta}</span>}
        </button>
      </h3>

      {open && (
        <div id={panelId} role="region" aria-labelledby={buttonId} className="px-5 pb-5 pt-1">
          {children}
        </div>
      )}
    </div>
  )
}
