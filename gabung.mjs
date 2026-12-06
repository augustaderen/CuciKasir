// gabung.mjs — menggabungkan modul Admin (frontend-admin/) ke dalam app Kasir (frontend/) jadi 1 web.
// Cara pakai: taruh file ini di root repo (sejajar folder "frontend" dan "frontend-admin"), lalu jalankan:
//     node gabung.mjs
// Hasil: /  = Pilih Peran,  /admin/* = Admin,  /kasir/* = Kasir.  Folder frontend-admin dihapus.
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const A = path.join(ROOT, 'frontend-admin')
const K = path.join(ROOT, 'frontend')
const AD = path.join(K, 'src', 'admin') // tujuan kode admin

const die = (m) => { console.error('\n✗ ' + m + '\n'); process.exit(1) }
const read = (p) => fs.readFileSync(p, 'utf8')
const write = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s) }
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
const warn = []
// Ganti teks persis; kalau tidak ketemu, beri peringatan (bukan berhenti)
const edit = (file, pairs) => {
  let s = read(file)
  for (const [from, to, label] of pairs) {
    if (!s.includes(from)) { warn.push(`${path.relative(ROOT, file)}: bagian "${label}" tidak ditemukan (mungkin sudah diubah)`); continue }
    s = s.split(from).join(to)
  }
  write(file, s)
}

if (!fs.existsSync(path.join(A, 'src')) || !fs.existsSync(path.join(K, 'src'))) die('Jalankan di root repo: harus ada folder "frontend-admin/src" dan "frontend/src".')
if (fs.existsSync(AD)) die('frontend/src/admin sudah ada, sepertinya penggabungan sudah pernah dijalankan.')

// 1) Pindahkan kode admin ke frontend/src/admin
for (const n of ['components', 'pages']) fs.cpSync(path.join(A, 'src', n), path.join(AD, n), { recursive: true })
fs.cpSync(path.join(A, 'src', 'store.jsx'), path.join(AD, 'store.jsx'))
fs.cpSync(path.join(A, 'public', 'logo.png'), path.join(K, 'public', 'logo.png'))

// 2) Sesuaikan kelas Tailwind v3 -> v4 + nama brand + path logo (di semua file admin)
for (const f of walk(AD).filter((f) => /\.jsx?$/.test(f))) {
  let s = read(f)
  s = s.replace(/(?<![-\w:\[])shadow-sm(?![-\w\[\/])/g, 'shadow-xs') // v3 shadow-sm -> v4 shadow-xs
  s = s.replace(/(?<![-\w:\[])shadow(?![-\w\[\/])/g, 'shadow-sm') // v3 shadow    -> v4 shadow-sm
  s = s.replace(/(?<![-\w:\[])rounded(?![-\w\[\/])/g, 'rounded-sm') // v3 rounded   -> v4 rounded-sm
  s = s.replace(/KasirCuci/g, 'CuciKasir')
  s = s.replace(/src="\.\/logo\.png"/g, 'src={`${import.meta.env.BASE_URL}logo.png`}')
  s = s.replace(/\?\? '\.\/logo\.png'/g, '?? `${import.meta.env.BASE_URL}logo.png`')
  write(f, s)
}

// 3) RoleSelect: tombol Kasir jadi link ke /kasir
{
  const f = path.join(AD, 'pages', 'RoleSelect.jsx')
  let s = read(f)
  s = s.replace(/import \{ useToast \} from '\.\.\/components\/ui\.jsx'\r?\n/, '')
  s = s.replace(/  const toast = useToast\(\)\r?\n/, '')
  const re = /<button type="button" onClick=\{\(\) => toast\([^)]*\)\}( className="[^"]*">\s*Buka sebagai Kasir <ArrowRight size=\{17\} \/>\s*)<\/button>/
  if (re.test(s)) s = s.replace(re, '<Link to="/kasir"$1</Link>')
  else warn.push('RoleSelect.jsx: tombol "Buka sebagai Kasir" tidak ditemukan, ubah manual jadi <Link to="/kasir">')
  write(f, s)
}

// 4) File baru: AdminApp, admin.css, Root, main, vercel.json
write(path.join(AD, 'AdminApp.jsx'), `// Modul Admin: "/admin" = pengaturan (5 tab), "/admin/antrean" = antrean & dapur.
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
`)

write(path.join(AD, 'admin.css'), `/* Gaya khusus modul Admin (Tailwind v4). Semua dibatasi di dalam .admin-root supaya
   tidak mengubah tampilan modul Kasir (mis. kelas .card milik kasir berbeda dengan milik admin). */
@import "@fontsource/plus-jakarta-sans/400.css";
@import "@fontsource/plus-jakarta-sans/500.css";
@import "@fontsource/plus-jakarta-sans/600.css";
@import "@fontsource/plus-jakarta-sans/700.css";
@import "@fontsource/plus-jakarta-sans/800.css";
@import "@fontsource/jetbrains-mono/400.css";
@import "@fontsource/jetbrains-mono/500.css";
@import "@fontsource/jetbrains-mono/700.css";
@reference "tailwindcss";

@layer base {
  /* Tailwind v4: warna border bawaan jadi currentColor; kembalikan seperti v3 agar tampilan admin sama */
  .admin-root *,
  .admin-root ::after,
  .admin-root ::before {
    border-color: var(--color-gray-200);
  }
  .admin-root {
    @apply min-h-screen bg-[#f8fafc] text-slate-900 antialiased;
    font-family: 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif;
  }
  .admin-root button {
    cursor: pointer;
  }
  .admin-root input,
  .admin-root textarea,
  .admin-root select {
    font-family: inherit;
  }
}

/* Di luar @layer supaya menang atas utilitas font-sans / font-mono bawaan Tailwind v4 */
.admin-root .font-sans {
  font-family: 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif;
}
.admin-root .font-mono {
  font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
}

@layer components {
  .admin-root .card {
    @apply rounded-[20px] border border-slate-200 bg-white p-0 shadow-none;
  }
  .field {
    @apply h-[46px] w-full rounded-xl border border-slate-300 bg-white px-4 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100;
  }
  .btn-primary {
    @apply inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-[14px] font-semibold text-white transition hover:bg-indigo-700 active:scale-[0.99];
  }
  .btn-soft {
    @apply inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-4 text-[14px] font-semibold text-slate-700 transition hover:bg-slate-200;
  }
  .num-input {
    @apply rounded-lg border border-slate-300 bg-slate-50 px-2.5 font-mono font-bold text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100;
  }
}

/* Cetak struk admin: hanya panel struk (.receipt-print) / pop up struk yang dicetak, lebar kertas thermal 80mm.
   (Kelas .print-area milik kasir tidak terpengaruh.) */
@media print {
  .admin-root .no-print { display: none !important; }
  .receipt-print, .receipt-print * { visibility: visible; }
  .receipt-print { position: absolute; left: 0; top: 0; width: 80mm; border: 0; box-shadow: none; }
  html.popup-open .receipt-print { display: none !important; }
  html.popup-open [role='dialog'], html.popup-open [role='dialog'] * { visibility: visible; }
  html.popup-open .fixed.inset-0 { position: static !important; background: none !important; }
  html.popup-open [role='dialog'] { position: absolute; left: 0; top: 0; width: 80mm; max-width: none; max-height: none; overflow: visible; border: 0; box-shadow: none; padding: 0; }
}
`)

write(path.join(K, 'src', 'Root.jsx'), `// Satu aplikasi, tiga bagian:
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
`)

write(path.join(K, 'src', 'main.jsx'), `import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import Root from './Root'
import './index.css'
createRoot(document.getElementById('root')).render(<BrowserRouter><Root/></BrowserRouter>)
`)

// Vercel: supaya reload di /admin/... dan /kasir/... tidak 404 (BrowserRouter)
write(path.join(K, 'vercel.json'), JSON.stringify({ rewrites: [{ source: '/(.*)', destination: '/index.html' }] }, null, 2) + '\n')

// 5) Sesuaikan file kasir (route sekarang diawali /kasir)
edit(path.join(K, 'src', 'App.jsx'), [['<Route path="*" element={<Navigate to="/" />} />', '<Route path="*" element={<Navigate to="/kasir" />} />', 'Navigate ke /']])
edit(path.join(K, 'src', 'pages', 'Queue.jsx'), [["nav('/pengantaran')", "nav('/kasir/pengantaran')", "nav('/pengantaran')"]])
edit(path.join(K, 'src', 'components', 'Navbar.jsx'), [
  ["import { NavLink } from 'react-router-dom'", "import { Link, NavLink } from 'react-router-dom'", 'import NavLink'],
  ['<NavLink to="/" end', '<NavLink to="/kasir" end', 'link Transaksi Baru'],
  ['to="/antrean"', 'to="/kasir/antrean"', 'link Antrean'],
  ['to="/pengantaran"', 'to="/kasir/pengantaran"', 'link Pengantaran'],
  ['to="/riwayat"', 'to="/kasir/riwayat"', 'link Riwayat'],
  ['        {DEMO && <span', '        <Link to="/" className="hidden sm:block text-xs font-semibold text-indigo-600 hover:underline">Ganti Peran</Link>\n\n        {DEMO && <span', 'tombol Ganti Peran'],
])

// 6) package.json kasir: tambah font admin
{
  const f = path.join(K, 'package.json')
  const j = JSON.parse(read(f))
  j.dependencies = { '@fontsource/jetbrains-mono': '^5.1.0', '@fontsource/plus-jakarta-sans': '^5.1.0', ...j.dependencies }
  write(f, JSON.stringify(j, null, 2) + '\n')
}

// 7) Hapus folder admin lama (kodenya sekarang ada di frontend/src/admin)
fs.rmSync(A, { recursive: true, force: true })

console.log('\n✓ Selesai. Admin sudah digabung ke frontend/.')
if (warn.length) console.log('\nPerhatian:\n - ' + warn.join('\n - '))
console.log('\nLangkah berikutnya:\n  cd frontend\n  npm install\n  npm run dev\n  (buka http://localhost:5173/  ->  Pilih Peran)\n')