import { NavLink } from 'react-router-dom'
import Icon from '../ui/Icon.jsx'
import { NAV_ITEMS } from '../../lib/nav.js'

export default function Sidebar({ collapsed, onToggle }) {
  return (
    <aside
      className="fixed top-0 left-0 h-screen bg-white border-r border-divider-blue shadow-card z-20 flex flex-col transition-[width] duration-200"
      style={{ width: collapsed ? 64 : 240 }}
    >
      <div className="h-16 flex items-center gap-3 px-4 border-b border-divider-blue">
        <div className="h-9 w-9 rounded-xl bg-hero flex items-center justify-center text-white font-bold shrink-0">
          K
        </div>
        {!collapsed && (
          <div className="leading-tight">
            <div className="text-navy font-bold text-sm">Kokomo</div>
            <div className="text-text-muted text-xs">Admin Console</div>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-3">
        {NAV_ITEMS.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              [
                'mx-2 my-0.5 flex items-center gap-3 rounded-xl px-3 h-10 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-card-tint-hi text-navy'
                  : 'text-text-slate hover:bg-chip hover:text-navy',
              ].join(' ')
            }
          >
            <Icon name={item.icon} size={20} />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <button
        onClick={onToggle}
        className="h-12 border-t border-divider-blue flex items-center justify-center gap-2 text-text-muted hover:text-navy hover:bg-chip transition-colors"
      >
        <Icon name={collapsed ? 'chevronRight' : 'chevronLeft'} size={18} />
        {!collapsed && <span className="text-xs">Collapse</span>}
      </button>
    </aside>
  )
}
