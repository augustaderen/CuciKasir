// Dashboard Pengaturan Admin: judul + tombol simpan + bar 5 tab. Tab terakhir yang dibuka diingat lewat sessionStorage.
import { useState } from 'react'
import Receipt from '../components/Receipt.jsx'
import Gate from '../components/Gate.jsx'
import { useAuth } from '../auth.jsx'
import { useToast } from '../components/ui.jsx'
import StoreTab from './tabs/StoreTab.jsx'
import ServiceTab from './tabs/ServiceTab.jsx'
import TransTab from './tabs/TransTab.jsx'
import StaffTab from './tabs/StaffTab.jsx'
import ChatTab from './tabs/ChatTab.jsx'

const TABS = ['Toko & Cabang', 'Layanan & Parfum', 'Transaksi & Ongkir', 'Kasir & Kurir', 'Template Chat']

// Tab 4 memakai 3 kolom (Struk ada di dalam tab); tab lain: konten kiri + Struk kanan
export default function Settings() {
  const toast = useToast()
  const { user } = useAuth()
  const [tab, setTab] = useState(() => {
    try {
      return Number(sessionStorage.getItem('kc-admin-tab')) || 0
    } catch {
      return 0
    }
  })
  const go = (i) => {
    setTab(i)
    try {
      sessionStorage.setItem('kc-admin-tab', String(i))
    } catch {
      /* ignore */
    }
  }
  const body = [<StoreTab />, <ServiceTab />, <TransTab />, <StaffTab />, <ChatTab />][tab]
  const three = tab === 3

  return (
    <main className="px-[18px] pb-10 pt-[23px] sm:px-[34px]">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-[30px] font-extrabold tracking-tight text-slate-900">Dashboard Pengaturan Admin</h1>
        <button type="button" disabled={!user} onClick={() => toast('Semua perubahan berhasil disimpan')} className="btn-primary h-[36px] px-5 !text-[12px]">
          Simpan Semua Perubahan
        </button>
      </div>

      <div role="tablist" className="mt-[20px] grid grid-cols-2 gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-slate-100/70 p-1.5 md:grid-cols-5">
        {TABS.map((t, i) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === i}
            onClick={() => go(i)}
            className={`flex h-[47px] items-center gap-2 rounded-xl px-3 text-left text-[12px] font-semibold transition ${
              tab === i ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:bg-white/70'
            }`}
          >
            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ${tab === i ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-700'}`}>{i + 1}</span>
            <span className="whitespace-nowrap">{t}</span>
          </button>
        ))}
      </div>

      <div className={`mt-[24px] grid items-start gap-[25px] ${three ? 'xl:grid-cols-3' : 'xl:grid-cols-[minmax(0,1fr)_602px]'}`}>
        <Gate>{body}
        {!three && <Receipt />}</Gate>
      </div>
    </main>
  )
}
