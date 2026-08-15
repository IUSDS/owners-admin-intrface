/**
 * Routed tabs — visually identical to <Tabs/>, but each tab is a real URL.
 *
 * Used by the Finance sections so they are deep-linkable, refresh-safe and
 * correct under the browser back button, which local tab state cannot give.
 */
import { NavLink } from 'react-router-dom'

export default function TabNav({ tabs, ariaLabel = 'Sections' }) {
  return (
    <nav aria-label={ariaLabel} className="inline-flex bg-card-tint-hi rounded-2xl p-1">
      {tabs.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end={t.end}
          className={({ isActive }) =>
            [
              'px-4 h-9 inline-flex items-center gap-2 rounded-xl text-sm font-medium transition-colors',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-border-blue/50',
              isActive ? 'bg-white text-navy shadow-card' : 'text-link hover:text-navy',
            ].join(' ')
          }
        >
          {t.label}
          {t.badge != null && (
            <span className="text-[11px] font-semibold text-text-muted tabular-nums">{t.badge}</span>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
