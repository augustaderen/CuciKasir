// Halaman awal: memilih peran akses. "Admin" membuka dashboard; "Kasir" hanya menampilkan info (modul kasir terpisah).
import { ArrowRight, Calculator, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useToast } from '../components/ui.jsx'

/** Satu kartu pilihan peran: ikon + tag, judul, deskripsi, dan tombol di sisi kanan. */
function RoleCard({ icon: Icon, tag, title, desc, tone, children }) {
  const dark = tone === 'dark'
  return (
    <div className="flex items-center justify-between gap-6 rounded-[20px] border border-slate-100 bg-white px-[25px] py-[25px] shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
      <div className="max-w-[500px]">
        <div className="flex items-center gap-3">
          <span className={`grid h-[51px] w-[51px] place-items-center rounded-xl ${dark ? 'bg-slate-100 text-slate-800' : 'bg-indigo-50 text-indigo-600'}`}>
            <Icon size={23} />
          </span>
          <span className={`rounded-full px-3.5 py-[6px] text-[12px] font-bold uppercase tracking-[0.08em] ${dark ? 'bg-slate-100 text-slate-700' : 'bg-indigo-50 text-indigo-700'}`}>{tag}</span>
        </div>
        <h2 className="mt-4 text-[22px] font-bold leading-tight text-slate-900">{title}</h2>
        <p className="mt-2 text-[15px] leading-[24px] text-slate-500">{desc}</p>
      </div>
      <div className="shrink-0 self-center">{children}</div>
    </div>
  )
}

/** Halaman pertama: memilih peran akses (Admin Pengaturan atau Kasir Outlet). */
export default function RoleSelect() {
  const toast = useToast()
  return (
    <main className="grid min-h-screen place-items-center bg-[#f8fafc] px-5 py-16">
      <div className="w-full max-w-[817px]">
        <div className="text-center">
          <img src="./logo.png" alt="" className="mx-auto h-[98px] w-auto" />
          <p className="mt-[25px] text-[25px] font-bold leading-none text-indigo-600">KasirCuci</p>
          <h1 className="mt-2.5 text-[32px] font-bold leading-tight tracking-tight text-slate-900">Pilih Peran Akses Operasional</h1>
        </div>

        <div className="mt-[39px] space-y-[23px]">
          <RoleCard icon={ShieldCheck} tone="dark" tag="Pusat Kendali Toko" title="Admin Pengaturan" desc="Atur profil toko, tarif kiloan & satuan, metode pembayaran QRIS, audit omset, dan akses staf.">
            <Link to="/admin" className="inline-flex h-[47px] items-center gap-2 rounded-xl bg-slate-900 px-[26px] text-[15px] font-semibold text-white hover:bg-slate-800">
              Buka Dashboard Admin <ArrowRight size={17} />
            </Link>
          </RoleCard>
          <RoleCard icon={Calculator} tag="Workstation Kasir" title="Kasir Outlet" desc="Buat transaksi baru, kelola antrean cucian, dan cetak struk tiket pelanggan.">
            <button type="button" onClick={() => toast('Modul Kasir dibuat terpisah dari dashboard admin')} className="inline-flex h-[47px] items-center gap-2 rounded-xl bg-indigo-600 px-[26px] text-[15px] font-semibold text-white hover:bg-indigo-700">
              Buka sebagai Kasir <ArrowRight size={17} />
            </button>
          </RoleCard>
        </div>
      </div>
    </main>
  )
}
