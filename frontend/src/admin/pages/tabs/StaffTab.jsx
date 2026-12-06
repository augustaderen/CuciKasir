// Tab 4 - Kasir & Kurir: kelola kasir (kode login otomatis), radius antar, dan armada kurir. Struk tampil sebagai kolom ketiga.
import { Bike, ChevronDown, Copy, KeyRound, Save, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useToast, digits } from '../../components/ui.jsx'
import { useAdmin } from '../../store.jsx'
import Receipt from '../../components/Receipt.jsx'

const Num = ({ n }) => <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-indigo-600 font-mono text-[11px] font-bold text-white">{n}</span>
const rand4 = () => String(Math.floor(1000 + Math.random() * 9000))

// 1 - Kasir: tambah (kode KSR-#### dibuat otomatis), salin kode, edit, hapus
function Cashiers() {
  const { outlets } = useAdmin()
  const toast = useToast()
  const [name, setName] = useState('')
  const [list, setList] = useState([
    { id: 1, name: 'Rina Sari', branch: 'Pusat Diponegoro', code: 'KSR-8492' },
    { id: 2, name: 'Hendra Setiawan', branch: 'Kaliurang Sleman', code: 'KSR-3921' },
    { id: 3, name: 'Budi Santoso', branch: 'Pusat Diponegoro', code: 'KSR-7104' },
  ])
  const copy = (c) => {
    navigator.clipboard?.writeText(c).catch(() => {})
    toast(`Kode ${c} disalin`)
  }
  const add = () => {
    if (!name.trim()) return toast('Isi nama lengkap kasir dulu')
    const code = `KSR-${rand4()}`
    setList([...list, { id: Date.now(), name: name.trim(), branch: outlets[0]?.name ?? '-', code }])
    setName('')
    toast(`Kasir ditambahkan, kode login ${code}`)
  }
  const rename = (c) => {
    const v = window.prompt('Ubah nama kasir', c.name)
    if (v && v.trim()) {
      setList(list.map((x) => (x.id === c.id ? { ...x, name: v.trim() } : x)))
      toast('Nama berhasil diperbarui')
    }
  }
  return (
    <section className="card px-[22px] pb-[22px] pt-[22px]">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <Num n="1" />
          <div>
            <h2 className="text-[16px] font-bold leading-tight text-slate-900">Manajemen Kasir Outlet</h2>
            <p className="text-[11px] leading-tight text-slate-500">Kode login kasir POS instan tanpa OTP</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-semibold text-indigo-700">{list.length} Kasir Aktif</span>
      </div>

      <div className="mt-[16px] rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <p className="flex items-center gap-2 text-[11px] font-bold text-indigo-700">
          <UserPlus size={14} /> Tambah Kasir Baru
        </p>
        <input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="Nama Lengkap Kasir..." className="mt-2.5 h-[29px] w-3/4 rounded-lg border border-slate-300 bg-white px-3 text-[11.5px] outline-none placeholder:text-slate-400 focus:border-indigo-500" />
        <button type="button" onClick={add} className="btn-primary mt-2.5 h-[28px] w-full gap-2 rounded-lg !text-[11px]">
          <KeyRound size={13} /> Simpan & Generate Kode Unik
        </button>
      </div>

      <div className="mt-3.5 space-y-[13px]">
        {list.map((c) => (
          <div key={c.id} className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 pb-[12px] pt-[14px]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[12px] font-bold leading-[18px] text-slate-900">{c.name}</p>
                <p className="mt-[3px] text-[11px] leading-4 text-slate-500">{c.branch}</p>
              </div>
              <button type="button" onClick={() => copy(c.code)} className="mt-0.5 inline-flex h-[26px] items-center gap-1.5 rounded-md border border-indigo-100 bg-indigo-50 px-2.5 font-mono text-[11px] font-bold text-indigo-700 hover:bg-indigo-100" aria-label={`Salin kode ${c.code}`}>
                {c.code} <Copy size={11} />
              </button>
            </div>
            <div className="mt-[11px] flex items-center justify-between border-t border-slate-200 pt-[9px] text-[11px]">
              <span className="text-slate-300">Kode Unik Login Kasir</span>
              <span className="font-medium">
                <button type="button" onClick={() => rename(c)} className="text-indigo-600 hover:underline">
                  Edit
                </button>
                <span className="mx-1.5 text-[8px] text-slate-300">●</span>
                <button type="button" onClick={() => setList(list.filter((x) => x.id !== c.id))} className="text-red-500 hover:underline">
                  Hapus
                </button>
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

// 2 - Radius maksimal antar-jemput (KM)
function Radius() {
  const [km, setKm] = useState('10')
  return (
    <section className="card px-[22px] pb-[20px] pt-[22px]">
      <div className="flex items-center gap-3">
        <Num n="2" />
        <div>
          <h2 className="text-[16px] font-bold leading-tight text-slate-900">Batas Maksimal Jarak Kurir</h2>
          <p className="text-[11px] leading-tight text-slate-500">Radius jangkauan layanan antar-jemput cucian</p>
        </div>
      </div>
      <div className="mt-[16px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 pb-[14px] pt-[12px]">
        <p className="text-[12px] font-bold text-slate-900">Radius Maksimal Antar-Jemput (KM):</p>
        <div className="mt-2 flex items-center gap-3">
          <input value={km} onChange={(e) => setKm(digits(e.target.value))} inputMode="numeric" aria-label="Radius maksimal (KM)" className="h-[33px] w-[112px] rounded-lg border border-slate-300 bg-white px-3 font-mono text-[13px] font-bold text-slate-900 outline-none focus:border-indigo-500" />
          <span className="font-mono text-[11px] text-slate-600">Kilometer (KM)</span>
        </div>
      </div>
    </section>
  )
}

// 3 - Armada kurir: tambah driver (kode KUR-####), wilayah tugas, edit, hapus
function Couriers() {
  const { outlets } = useAdmin()
  const toast = useToast()
  const [form, setForm] = useState({ name: '', wa: '', base: outlets[0]?.name ?? '' })
  const [list, setList] = useState([
    { id: 1, name: 'Budi Prasetyo', base: 'Pusat Diponegoro', wa: '0813-8822-1004', code: 'KUR-3819', zone: 'Pusat Diponegoro' },
    { id: 2, name: 'Agus Setiawan', base: 'Kaliurang Sleman', wa: '0821-4455-6677', code: 'KUR-5512', zone: 'Kaliurang Sleman' },
  ])
  const add = () => {
    if (!form.name.trim() || !form.wa.trim()) return toast('Isi nama dan nomor WhatsApp kurir')
    const code = `KUR-${rand4()}`
    setList([...list, { id: Date.now(), name: form.name.trim(), base: form.base, wa: form.wa.trim(), code, zone: form.base }])
    setForm({ ...form, name: '', wa: '' })
    toast(`Kurir ditambahkan, kode login ${code}`)
  }
  const copy = (c) => {
    navigator.clipboard?.writeText(c).catch(() => {})
    toast(`Kode ${c} disalin`)
  }
  return (
    <section className="card px-[22px] pb-[22px] pt-[22px]">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <Num n="3" />
          <div>
            <h2 className="text-[16px] font-bold leading-snug text-slate-900">Manajemen Armada Kurir Pengantaran</h2>
            <p className="text-[11px] leading-tight text-slate-500">Driver antar-jemput & login kurir tanpa OTP</p>
          </div>
        </div>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-1 text-center text-[10px] font-semibold leading-tight text-emerald-700">{list.length} Driver Siap</span>
      </div>

      <div className="mt-[16px] rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
        <p className="flex items-center gap-2 text-[11px] font-bold text-emerald-700">
          <Bike size={15} /> Tambah Driver Kurir Baru
        </p>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nama Lengkap Kurir..." className="h-[28px] rounded-lg border border-slate-300 bg-white px-3 text-[11.5px] outline-none placeholder:text-slate-400 focus:border-emerald-500" />
          <input value={form.wa} onChange={(e) => setForm({ ...form, wa: e.target.value })} placeholder="No WhatsApp Kurir (08xx)..." className="h-[28px] rounded-lg border border-slate-300 bg-white px-3 text-[11.5px] outline-none placeholder:text-slate-400 focus:border-emerald-500" />
        </div>
        <div className="mt-2.5 flex gap-2.5">
          <div className="relative flex-1">
            <select value={form.base} onChange={(e) => setForm({ ...form, base: e.target.value })} aria-label="Home base" className="h-[28px] w-full appearance-none rounded-lg border border-slate-300 bg-white pl-3 pr-8 text-[11.5px] outline-none focus:border-emerald-500">
              {outlets.map((o) => (
                <option key={o.id} value={o.name}>
                  Home Base: {o.name}
                </option>
              ))}
            </select>
            <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          </div>
          <button type="button" onClick={add} className="inline-flex h-[28px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-[11px] font-semibold text-white hover:bg-emerald-700">
            <Save size={13} /> Simpan Kurir
          </button>
        </div>
      </div>

      <div className="mt-3.5 space-y-3">
        {list.map((c) => (
          <div key={c.id} className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 pb-[12px] pt-[12px]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="flex items-center gap-2 text-[12px] font-bold text-slate-900">
                  {c.name} <span className="rounded-sm bg-emerald-100 px-1.5 py-[2px] text-[9px] font-semibold text-emerald-700">Motor • Aktif</span>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {c.base} • {c.wa}
                </p>
              </div>
              <button type="button" onClick={() => copy(c.code)} aria-label={`Salin kode ${c.code}`} className="inline-flex h-[26px] items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 font-mono text-[11px] font-bold text-emerald-700 hover:bg-emerald-100">
                {c.code} <Copy size={11} />
              </button>
            </div>
            <div className="mt-3 flex items-center gap-2 border-t border-slate-200 pt-3 text-[11.5px] font-semibold text-slate-700">
              Wilayah Tugas:
              <div className="relative">
                <select value={c.zone} onChange={(e) => setList(list.map((x) => (x.id === c.id ? { ...x, zone: e.target.value } : x)))} aria-label={`Wilayah ${c.name}`} className="h-[28px] w-[155px] appearance-none rounded-lg border border-slate-300 bg-white pl-3 pr-8 text-[11.5px] font-normal outline-none focus:border-emerald-500">
                  {outlets.map((o) => (
                  <option key={o.id} value={o.name}>
                  {o.name}
                  </option>
                ))}
                </select>
                <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const v = window.prompt('Ubah nama kurir', c.name)
                  if (v && v.trim()) {
      setList(list.map((x) => (x.id === c.id ? { ...x, name: v.trim() } : x)))
      toast('Nama berhasil diperbarui')
    }
                }}
                className="h-[28px] rounded-md bg-slate-200 px-3 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-300"
              >
                Edit
              </button>
              <button type="button" onClick={() => setList(list.filter((x) => x.id !== c.id))} className="h-[28px] rounded-md bg-red-50 px-3 text-[11.5px] font-semibold text-red-600 hover:bg-red-100">
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export default function StaffTab() {
  return (
    <>
      <Cashiers />
      <div className="space-y-[26px]">
        <Radius />
        <Couriers />
      </div>
      <Receipt />
    </>
  )
}
