// Modul Admin: "/admin" = pengaturan (5 tab), "/admin/antrean" = antrean & dapur.
// Dipasang di Root.jsx pada route /admin/*; semua gaya admin dibatasi di dalam .admin-root (lihat admin.css).
import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Shell from './components/Shell.jsx'
import Settings from './pages/Settings.jsx'
import Queue from './pages/Queue.jsx'
import { ToastProvider } from './components/ui.jsx'
import { AdminProvider } from './store.jsx'

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function AdminApp() {
  return (
    <div className="admin-root">
      <ToastProvider>
        <AdminProvider>
          <ScrollTop />
          <Routes>
            {/* Semua halaman admin memakai Shell (header + footer) */}
            <Route element={<Shell />}>
              <Route index element={<Settings />} />
              <Route path="antrean" element={<Queue />} />
            </Route>
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </AdminProvider>
      </ToastProvider>
    </div>
  )
}
