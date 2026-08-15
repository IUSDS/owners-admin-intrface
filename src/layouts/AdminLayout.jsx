import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar.jsx'
import Topbar from '../components/layout/Topbar.jsx'
import { ToastProvider } from '../components/ui/Toast.jsx'
import { FinanceConfigProvider } from '../context/FinanceConfigContext.jsx'

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false)

  return (
    // Finance config is provider-level (not finance-route-level) because the
    // booking detail page needs the same rule vocabulary to show which figures
    // came from an override rather than the global rule.
    <ToastProvider>
      <FinanceConfigProvider>
        <div className="min-h-screen bg-shell">
          <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(v => !v)} />
          <div
            className="flex flex-col min-h-screen transition-[margin] duration-200"
            style={{ marginLeft: collapsed ? 64 : 240 }}
          >
            <Topbar />
            <main className="flex-1 px-8 py-6">
              <Outlet />
            </main>
          </div>
        </div>
      </FinanceConfigProvider>
    </ToastProvider>
  )
}
