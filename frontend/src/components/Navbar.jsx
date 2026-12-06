import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Plus, ClipboardList, History, Bike, LogOut, LogIn, ChevronDown } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { DEMO } from '../services'
import { LOGO } from '../utils/brand'
import Modal from './Modal'

const initials = name => name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

export default function Navbar() {
  const { session, logout, openLogin } = useApp()
  const [menu, setMenu] = useState(false), [confirm, setConfirm] = useState(false)
  const cls = ({ isActive }) => `flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold whitespace-nowrap ${isActive ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`
  const o = session?.outlet

  // Header menempel di atas (sticky) dan memakai lebar penuh, sehingga logo berada di pojok kiri.
  return <header className="sticky top-0 z-50 w-full bg-white border-b border-slate-200 shadow-sm print:hidden">
    <div className="w-full px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center gap-x-3 gap-y-2">

      {/* Kiri: logo + outlet */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <img src={LOGO} alt="Logo CuciKasir" className="w-9 h-9 object-contain" />
          <span className="font-extrabold text-indigo-700 text-lg">CuciKasir</span>
        </div>

        {o && <div className="hidden sm:flex items-center gap-2 text-xs border rounded-lg px-2 py-1 bg-slate-50">
          {o.logo
            ? <img src={o.logo} alt="" className="w-5 h-5 object-contain" onError={e => { e.currentTarget.style.display = 'none' }} />
            : <span aria-hidden="true">🏪</span>}
          <span>{o.name} - {o.branch}</span>
        </div>}

        <Link to="/" className="hidden sm:block text-xs font-semibold text-indigo-600 hover:underline">Ganti Peran</Link>

        {DEMO && <span className="text-[10px] font-bold bg-amber-100 text-amber-800 rounded px-2 py-0.5">DEMO MODE</span>}
      </div>

      {/* Tengah: menu (urutan: Transaksi Baru, Antrean Cucian, Pengantaran, Riwayat) */}
      <nav className="order-last w-full overflow-x-auto md:order-none md:w-auto md:mx-auto flex gap-1 bg-slate-50 rounded-xl p-1">
        <NavLink to="/kasir" end className={cls}><Plus size={16} />Transaksi Baru</NavLink>
        <NavLink to="/kasir/antrean" className={cls}><ClipboardList size={16} />Antrean Cucian</NavLink>
        <NavLink to="/kasir/pengantaran" className={cls}><Bike size={16} />Pengantaran</NavLink>
        <NavLink to="/kasir/riwayat" className={cls}><History size={16} />Riwayat</NavLink>
      </nav>

      {/* Kanan: akun */}
      <div className="relative ml-auto md:ml-0 shrink-0">
        {session ? <>
          <button onClick={() => setMenu(!menu)} className="flex items-center gap-2 text-left">
            <span className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 grid place-items-center text-xs font-bold">{initials(session.cashier.name)}</span>
            <span className="text-xs leading-tight"><b>{session.cashier.name}</b><br />Kasir • {session.cashier.code}</span>
            <ChevronDown size={14} />
          </button>
          {menu && <div className="absolute right-0 mt-2 w-48 bg-white border rounded-xl shadow-lg p-1 z-40">
            <div className="px-3 py-2 text-xs text-slate-500">{o.name} - {o.branch}</div>
            <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg" onClick={() => { setMenu(false); setConfirm(true) }}><LogOut size={14} />Logout</button>
          </div>}
        </> : <div className="flex items-center gap-3">
          <span className="hidden sm:block text-xs leading-tight text-slate-500"><b className="text-slate-700">Tamu</b><br />Belum masuk</span>
          <button className="btn flex items-center gap-1.5" onClick={openLogin}><LogIn size={14} />Masuk</button>
        </div>}
      </div>
    </div>

    {confirm && <Modal title="Keluar dari Sesi Kasir?" onClose={() => setConfirm(false)}>
      <p className="text-sm text-slate-500">Anda perlu memasukkan kode unik kasir kembali untuk menyimpan transaksi dan melihat data outlet.</p>
      <div className="flex justify-end gap-2 mt-4"><button className="btn2" onClick={() => setConfirm(false)}>Batal</button><button className="btn bg-red-600 hover:bg-red-700" onClick={() => { setConfirm(false); logout() }}>Ya, Logout</button></div>
    </Modal>}
  </header>
}