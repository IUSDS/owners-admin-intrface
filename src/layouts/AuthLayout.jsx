import { Outlet } from 'react-router-dom'

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-shell flex items-start md:items-center justify-center px-4 py-6 sm:py-10">
      <Outlet />
    </div>
  )
}
