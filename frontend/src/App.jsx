import { Routes, Route, Navigate } from 'react-router-dom'
import { LogIn, Eye } from 'lucide-react'
import { useApp } from './context/AppContext'
import Navbar from './components/Navbar'
import LoginModal from './components/LoginModal'
import Pos from './pages/Pos'
import History from './pages/History'
import Queue from './pages/Queue'
import Delivery from './pages/Delivery'
import useIdleTimeout from './hooks/useIdleTimeout'

export default function App() {
  const { session, ready, catalog, catalogFailed, error, clearError, loginOpen, openLogin, logout } = useApp()
  
  useIdleTimeout(() => {
    logout()
    openLogin()
  }, 15 * 60 * 1000, Boolean(session))

  if (!ready) return null

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f7fc]">
      <Navbar />

      {/* Halaman bisa dilihat tanpa login; login hanya muncul saat diminta (tombol "Masuk"). */}
      {!session && loginOpen && <LoginModal />}

      <main className="w-full flex-1 px-4 sm:px-6 lg:px-8 pt-5 pb-24">
        
        {!session && (
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 text-sm text-indigo-800">
            <Eye size={16} className="shrink-0" />
            <span> Mode pratinjau: Anda belum masuk. Transaksi, antrean, riwayat, dan pengantaran baru aktif setelah login kasir.</span>
          </div>
        )}


        {error && (
          <div role="alert" className="mb-3 flex justify-between bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">
            {error}
            <button onClick={clearError} aria-label="Tutup">✕</button>
          </div>
        )}

        {!catalog ? (
          catalogFailed
            ? <p className="p-8 text-center text-slate-500">Data layanan belum bisa dimuat. Silakan masuk atau coba lagi nanti.</p>
            : <p className="p-8 text-center text-slate-500">Memuat...</p>
        ) : (
          <Routes>
            <Route path="/" element={<Pos />} />
            <Route path="/antrean" element={<Queue />} />
            <Route path="/riwayat" element={<History />} />
            <Route path="/pengantaran" element={<Delivery />} />
            <Route path="*" element={<Navigate to="/kasir" />} />
          </Routes>
        )}
      </main>
    </div>
  )
}
