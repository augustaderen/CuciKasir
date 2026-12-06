// Satu aplikasi, tiga bagian:
//   /        -> Pilih Peran (landing)
//   /admin/* -> modul Admin
//   /kasir/* -> modul Kasir (halaman POS, antrean, pengantaran, riwayat)
import { Route, Routes } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import App from './App'
import RoleSelect from './admin/pages/RoleSelect.jsx'
import AdminApp from './admin/AdminApp.jsx'
import './admin/admin.css'

export default function Root() {
  return (
    <Routes>
      <Route path="/" element={<div className="admin-root"><RoleSelect /></div>} />
      <Route path="/admin/*" element={<AdminApp />} />
      <Route path="/kasir/*" element={<AppProvider><App /></AppProvider>} />
      <Route path="*" element={<div className="admin-root"><RoleSelect /></div>} />
    </Routes>
  )
}
