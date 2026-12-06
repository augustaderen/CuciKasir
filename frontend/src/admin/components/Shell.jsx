// Kerangka halaman admin: header (logo, menu, profil) + footer. Isi halaman tampil di <Outlet />.
import { LayoutDashboard, Soup } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'

const navCls = ({ isActive }) =>
  `inline-flex h-[36px] items-center gap-[7px] rounded-xl px-[14px] text-[14px] font-semibold transition ${
    isActive ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
  }`

export default function Shell() {
  const queue = useLocation().pathname === '/admin/antrean'
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b-[3px] border-slate-200/80 bg-white">
        <div className={`flex items-center justify-between gap-4 ${queue ? 'h-[75px] pl-[50px] pr-[36px]' : 'h-[64px] pl-[28px] pr-[32px]'}`}>
          <div className="flex flex-1 items-center gap-3">
            <Link to="/" className="flex items-center gap-1">
              <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" className="h-[26px] w-auto" />
              <span className="text-[18px] font-bold tracking-tight text-indigo-600">CuciKasir</span>
            </Link>
          </div>

          <nav className="flex rounded-2xl border border-slate-200 bg-slate-50 p-[5px]" aria-label="Menu utama">
            <NavLink to="/admin" end className={navCls}>
              <LayoutDashboard size={15} /> Dashboard Admin
            </NavLink>
            <NavLink to="/admin/antrean" className={navCls}>
              <Soup size={15} /> Antrean & Dapur
            </NavLink>
          </nav>

          <div className="flex flex-1 items-center justify-end gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-slate-900 text-[12px] font-bold text-white">SA</span>
            <div className="hidden leading-tight sm:block">
              <p className="text-[14px] font-bold text-slate-900">Super Admin Pusat</p>
              <p className="text-[11px] text-slate-400">HQ Operation Suite</p>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1">
        <Outlet />
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-[34px] py-[14px] text-[12px] text-slate-500">
        <p className="flex items-center gap-2">
          © 2025 CuciKasir POS Network. Versi 3.4.1 (Pusat)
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
