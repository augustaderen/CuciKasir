export default function Shell() {
  const { user } = useAuth()
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b-[3px] border-slate-200/80 bg-white">
        <div className="flex h-[64px] items-center justify-between gap-4 pl-[28px] pr-[32px]">
          <div className="flex flex-1 items-center gap-3">
            <Link to="/" className="flex items-center gap-1">
              <img src={import.meta.env.BASE_URL + 'logo.png'} alt="" className="h-[26px] w-auto" />
              <span className="text-[18px] font-bold tracking-tight text-indigo-600">KasirCuci</span>
            </Link>
            <Link to="/" className="hidden text-xs font-semibold text-indigo-600 hover:underline sm:block">Ganti Peran</Link>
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

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-[34px] py-[14px] text-[12px] text-slate-500">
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
