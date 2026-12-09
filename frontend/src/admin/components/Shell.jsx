// Kerangka halaman admin: header (logo + Ganti Peran, menu, profil) + footer. Isi halaman tampil di <Outlet />.
// Profil kanan atas: kalau belum login muncul menu "Masuk Akun Admin" / "Daftar Akun Baru"; kalau sudah login muncul tombol Keluar.
import { useEffect, useRef, useState } from 'react'
import { LayoutDashboard, LogIn, LogOut, Soup, UserPlus } from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import useIdleTimeout from '../../hooks/useIdleTimeout'

const navCls = ({ isActive }) =>
  `inline-flex h-[36px] flex-1 items-center justify-center gap-[7px] rounded-xl px-[10px] text-[13px] font-semibold transition sm:px-[14px] sm:text-[14px] lg:flex-none ${isActive ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
  }`

const initials = (n) => n.split(' ').filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase()
const itemCls = 'flex w-full items-center gap-2.5 rounded-lg px-3 py-[9px] text-left text-[12.5px] font-semibold hover:bg-slate-50'

/** Profil di kanan atas + menu tarik-turun. */
function Profile() {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  useEffect(() => {
    if (!open) return
    const out = (e) => !box.current?.contains(e.target) && setOpen(false)
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', out)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', out)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  const name = user?.name ?? 'Super Admin Pusat'
  const sub = user ? user.outlet || user.email : 'HQ Operation Suite'
  const go = (to) => { setOpen(false); nav(to) }
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} className="flex items-center gap-3 rounded-xl text-left">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-slate-900 text-[12px] font-bold text-white">{user ? initials(name) : 'SA'}</span>
        <div className="hidden leading-tight sm:block">
          <p className="text-[14px] font-bold text-slate-900">{name}</p>
          <p className="text-[11px] text-slate-400">{sub}</p>
        </div>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-[calc(100%+12px)] z-40 w-[210px] rounded-xl border border-slate-100 bg-white p-1.5 shadow-[0_10px_30px_rgba(15,23,42,0.12)]">
          {user ? (
            <button type="button" role="menuitem" onClick={async () => { setOpen(false); await logout(); nav('/admin') }} className={itemCls + ' text-red-600'}>
              <LogOut size={15} /> Keluar
            </button>
          ) : (
            <>
              <button type="button" role="menuitem" onClick={() => go('/admin/masuk')} className={itemCls + ' text-indigo-700'}>
                <LogIn size={15} /> Masuk Akun Admin
              </button>
              <button type="button" role="menuitem" onClick={() => go('/admin/daftar')} className={itemCls + ' text-slate-700'}>
                <UserPlus size={15} /> Daftar Akun Baru
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default function Shell() {
  const { user, logout } = useAuth()
  const nav = useNavigate()

  useIdleTimeout(async () => {
    await logout()
    nav('/admin/masuk', { replace: true })
  }, 15 * 60 * 1000, Boolean(user))
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b-[3px] border-slate-200/80 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-[16px] py-[10px] sm:px-[28px] lg:h-[64px] lg:flex-nowrap lg:py-0">
          <div className="flex items-center gap-3 lg:flex-1">
            <Link to="/" className="flex items-center gap-1">
              <img src={import.meta.env.BASE_URL + 'logo.png'} alt="" className="h-[26px] w-auto" />
              <span className="text-[18px] font-bold tracking-tight text-indigo-600">KasirCuci</span>
            </Link>
            <Link to="/" className="text-xs font-semibold text-indigo-600 hover:underline">Ganti Peran</Link>
          </div>

          <nav className="order-3 flex w-full rounded-2xl border border-slate-200 bg-slate-50 p-[5px] lg:order-none lg:w-auto" aria-label="Menu utama">
            <NavLink to="/admin" end className={navCls}>
              <LayoutDashboard size={15} /> Dashboard Admin
            </NavLink>
            <NavLink to="/admin/antrean" className={navCls}>
              <Soup size={15} /> Antrean & Dapur
            </NavLink>
          </nav>

          <div className="flex items-center justify-end gap-3 lg:flex-1">
            <Profile />
          </div>
        </div>
      </header>

      <div className="flex-1">
        {/* Mode tamu: hanya bisa melihat; mengisi/mengubah data aktif setelah login */}
        {!user && (
          <div className="mx-[18px] mt-[18px] sm:mx-[34px]">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 text-sm text-indigo-800">
              <span>Mode pratinjau: Anda belum masuk. Pengaturan hanya bisa dilihat; mengisi atau mengubah data aktif setelah login admin.</span>
            </div>
          </div>
        )}
        <Outlet />
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-[18px] py-[14px] text-[12px] text-slate-500 sm:px-[34px]">
        <p className="flex items-center gap-2">
          © 2025 KasirCuci POS Network. Versi 3.4.1 (Pusat)
          <span className="h-[7px] w-[7px] rounded-full bg-emerald-500" />
          <span className="font-medium text-emerald-700">Semua Layanan Normal</span>
        </p>
        <p className="font-mono text-[11px] text-slate-500">
          Server: ID-JKT-01 <span className="ml-3">Sync: Realtime</span>
        </p>
      </footer>
    </div>
  )
}