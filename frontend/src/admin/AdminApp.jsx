// Modul Admin: "/admin" = pengaturan (5 tab), "/admin/antrean" = antrean & dapur, "/admin/masuk" dan "/admin/daftar" = login.
// Dipasang di Root.jsx pada route /admin/*; semua gaya admin dibatasi di dalam .admin-root (lihat admin.css).
import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Shell from './components/Shell.jsx'
import Settings from './pages/Settings.jsx'
import Queue from './pages/Queue.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import { ToastProvider } from './components/ui.jsx'
import { AdminProvider } from './store.jsx'
import { AuthProvider } from './auth.jsx'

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
        <AuthProvider>
          <AdminProvider>
            <ScrollTop />
            <Routes>
              {/* Halaman login: tanpa header/footer */}
              <Route path="masuk" element={<Login />} />
              <Route path="daftar" element={<Register />} />
              {/* Halaman admin memakai Shell (header + footer) */}
              <Route element={<Shell />}>
                <Route index element={<Settings />} />
                <Route path="antrean" element={<Queue />} />
              </Route>
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </AdminProvider>
        </AuthProvider>
      </ToastProvider>
    </div>
  )
}
