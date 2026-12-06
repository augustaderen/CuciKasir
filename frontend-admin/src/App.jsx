// Daftar halaman: "/" = pilih peran, "/admin" = pengaturan (5 tab), "/admin/antrean" = antrean & dapur.
import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Shell from './components/Shell.jsx'
import Settings from './pages/Settings.jsx'
import Queue from './pages/Queue.jsx'
import RoleSelect from './pages/RoleSelect.jsx'

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <ScrollTop />
      <Routes>
        {/* Halaman pertama: pilih peran (admin / kasir) */}
        <Route path="/" element={<RoleSelect />} />
        {/* Semua halaman admin memakai Shell (header + footer) */}
        <Route element={<Shell />}>
          <Route path="/admin" element={<Settings />} />
          <Route path="/admin/antrean" element={<Queue />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
