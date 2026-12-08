// Tab 4 - Kasir & Kurir: kelola kasir (kode login otomatis), radius antar, dan armada kurir. Struk tampil sebagai kolom ketiga.
// Tombol Edit dan Hapus membuka pop up di tengah layar (sama seperti pop up Cabang).
import { Bike, ChevronDown, Copy, KeyRound, Save, UserPlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { MField, Modal, ModalActions, digits, mInput, modalPrimary, useToast } from '../../components/ui.jsx'
import { useAdmin } from '../../store.jsx'
import { useAuth } from '../../auth.jsx'
import { http } from '../../../services/http'
import { DEMO } from '../../../services'
import Receipt from '../../components/Receipt.jsx'

const Num = ({ n }) => <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-indigo-600 font-mono text-[11px] font-bold text-white">{n}</span>
const rand4 = () => String(Math.floor(1000 + Math.random() * 9000))

/**
 * Pop up Edit di tengah layar (dipakai kasir dan kurir).
 * fields: [{ key, label, type: 'text' | 'tel' | 'select', options?, required?, min? }]
 * Nomor HP (type 'tel') otomatis hanya menerima angka.
 */
function EditModal({ title, sub, fields, initial, onSave, onClose }) {
  const toast = useToast()
  const [f, setF] = useState(initial)
  const valid = fields.every((x) => {
    const v = String(f[x.key] ?? '').trim()
    return (!x.required || v) && (!x.min || v.length >= x.min)
  })
  const save = () => {
    if (!valid) return toast('Lengkapi semua kolom dengan benar (nomor WhatsApp minimal 9 angka)')
    onSave(f)
    onClose()
  }
  return (
    <Modal open onClose={onClose} width={481} labelledBy="edit-title">
      <h3 id="edit-title" className="text-[16px] font-bold leading-tight text-slate-900">{title}</h3>
      {sub && <p className="mt-1 text-[12.5px] leading-[15px] text-slate-500">{sub}</p>}

      <div className="mt-[18px] space-y-[16px]">
        {fields.map((x) => (
          <MField key={x.key} label={x.label + (x.required ? ' *' : '')}>
            {x.type === 'select' ? (
              <select value={f[x.key] ?? ''} onChange={(e) => setF({ ...f, [x.key]: e.target.value })} className={mInput}>
                {(x.options.includes(f[x.key]) ? x.options : [f[x.key], ...x.options]).map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            ) : (
              <input
                value={f[x.key] ?? ''}
                onChange={(e) => setF({ ...f, [x.key]: x.type === 'tel' ? digits(e.target.value).slice(0, 15) : e.target.value })}
                inputMode={x.type === 'tel' ? 'numeric' : undefined}
                className={mInput}
              />
            )}
          </MField>
        ))}
      </div>

      <ModalActions onCancel={onClose} cancelW={127}>
        <button type="button" onClick={save} disabled={!valid} className={`${modalPrimary} disabled:cursor-not-allowed disabled:opacity-50`}>
          <Save size={15} /> Simpan Perubahan
        </button>
      </ModalActions>
    </Modal>
  )
}

/** Pop up konfirmasi hapus di tengah layar (kasir dan kurir). `item` kosong = tertutup. */
function ConfirmDelete({ item, label, onClose, onYes }) {
  return (
    <Modal open={Boolean(item)} onClose={onClose} width={400} labelledBy="del-title">
      <h3 id="del-title" className="text-[16px] font-bold text-slate-900">Hapus {label} ini?</h3>
      <p className="mt-2 text-[12.5px] leading-5 text-slate-500">
        <b className="text-slate-800">{item?.name}</b> ({item?.code}) akan dihapus dari daftar, dan kode loginnya tidak bisa dipakai lagi.
      </p>
      <ModalActions onCancel={onClose} cancelW={106}>
        <button type="button" onClick={onYes} className="inline-flex h-[44px] flex-1 items-center justify-center rounded-xl bg-red-600 text-[14px] font-semibold text-white hover:bg-red-700">
          Ya, Hapus {label[0].toUpperCase() + label.slice(1)}
        </button>
      </ModalActions>
    </Modal>
  )
}

// 1 - Kasir: tambah (kode KSR-#### dibuat otomatis), salin kode, edit (pop up), hapus (konfirmasi)
function Cashiers() {
  const { outlets } = useAdmin()
  const { user } = useAuth()
  const toast = useToast()
  const [name, setName] = useState('')
  const [editing, setEditing] = useState(null)
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)
  const [list, setList] = useState([
    { id: 1, name: 'Rina Sari', branch: 'Pusat Diponegoro', code: 'KSR-8492' },
    { id: 2, name: 'Hendra Setiawan', branch: 'Kaliurang Sleman', code: 'KSR-3921' },
    { id: 3, name: 'Budi Santoso', branch: 'Pusat Diponegoro', code: 'KSR-7104' },
  ])

  useEffect(() => {
    if (DEMO || !user) return
    http.get('/admin/users').then(({ data }) => {
      const rows = (data?.data || []).filter((u) => u.role === 'kasir')
      if (rows.length) {
        setList(rows.map((u) => ({ id: u.id, name: u.name, branch: outlets[0]?.name ?? 'Outlet Pusat', code: u.cashier_code || '-' })))
      }
    }).catch(() => {})
  }, [user, outlets])

  const copy = (c) => {
    navigator.clipboard?.writeText(c).catch(() => {})
    toast(`Kode ${c} disalin`)
  }
  const add = async () => {
    if (!name.trim() || busy) return toast('Isi nama lengkap kasir dulu')
    if (DEMO || !user) {
      const code = `KSR-${rand4()}`
      setList([...list, { id: Date.now(), name: name.trim(), branch: outlets[0]?.name ?? '-', code }])
      setName('')
      return toast(`Kasir ditambahkan, kode login ${code}`)
    }
    setBusy(true)
    try {
      const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '') || 'kasir'
      const email = `${slug}.${rand4()}@cahayalaundry.com`
      const { data } = await http.post('/admin/users', { name: name.trim(), email, password: 'password123', role: 'kasir' })
      const u = data?.data
      setList((prev) => [...prev, { id: u.id, name: u.name, branch: outlets[0]?.name ?? 'Outlet Pusat', code: u.cashier_code }])
      setName('')
      toast(`Kasir disimpan ke database, kode login ${u.cashier_code}`)
    } catch (e) {
      toast(e.response?.data?.message || 'Gagal menambah kasir')
    } finally {
      setBusy(false)
    }
  }
  const remove = async () => {
    if (!DEMO && user) {
      try {
        await http.delete(`/admin/users/${del.id}`)
      } catch {
        return toast('Gagal menghapus kasir dari database')
      }
    }
    setList(list.filter((x) => x.id !== del.id))
    toast('Kasir dihapus dari database')
    setDel(null)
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
                <button type="button" onClick={() => setEditing(c)} className="text-indigo-600 hover:underline">
                  Edit
                </button>
                <span className="mx-1.5 text-[8px] text-slate-300">●</span>
                <button type="button" onClick={() => setDel(c)} className="text-red-500 hover:underline">
                  Hapus
                </button>
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* key = form di-reset tiap kali pop up dibuka */}
      {editing && (
        <EditModal
          key={editing.id}
          title="Edit Data Kasir"
          sub="Ubah nama dan outlet kasir. Kode login tidak berubah."
          initial={editing}
          fields={[
            { key: 'name', label: 'Nama Lengkap Kasir', type: 'text', required: true },
            { key: 'branch', label: 'Outlet', type: 'select', options: outlets.map((o) => o.name) },
          ]}
          onSave={async (v) => {
            if (!DEMO && user) {
              try {
                await http.patch(`/admin/users/${v.id}`, { name: v.name.trim() })
              } catch {
                return toast('Gagal memperbarui data kasir di database')
              }
            }
            setList(list.map((x) => (x.id === v.id ? { ...x, name: v.name.trim(), branch: v.branch } : x)))
            toast('Data kasir diperbarui')
          }}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDelete item={del} label="kasir" onClose={() => setDel(null)} onYes={remove} />
    </section>
  )
}

// 2 - Radius maksimal antar (KM) — tersinkron ke Supabase & divalidasi di POS Kasir
function Radius() {
  const { maxRadiusKm, saveMaxRadius } = useAdmin()
  const toast = useToast()
  const [km, setKm] = useState(String(maxRadiusKm))
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setKm(String(maxRadiusKm))
  }, [maxRadiusKm])

  const save = async () => {
    if (saving) return
    setSaving(true)
    try {
      const val = await saveMaxRadius(km)
      toast(`Batas radius antar disimpan: ${val} KM (sinkron ke Kasir)`)
    } catch (e) {
      toast(e.response?.data?.message || e.message || 'Gagal menyimpan radius')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="card px-[22px] pb-[20px] pt-[22px]">
      <div className="flex items-center gap-3">
        <Num n="2" />
        <div>
          <h2 className="text-[16px] font-bold leading-tight text-slate-900">Batas Maksimal Jarak Kurir</h2>
          <p className="text-[11px] leading-tight text-slate-500">Radius jangkauan layanan antar cucian</p>
        </div>
      </div>
      <div className="mt-[16px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 pb-[14px] pt-[12px]">
        <p className="text-[12px] font-bold text-slate-900">Radius Maksimal Antar (KM):</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <input value={km} onChange={(e) => setKm(digits(e.target.value))} onKeyDown={(e) => e.key === 'Enter' && save()} inputMode="numeric" aria-label="Radius maksimal (KM)" className="h-[33px] w-[112px] rounded-lg border border-slate-300 bg-white px-3 font-mono text-[13px] font-bold text-slate-900 outline-none focus:border-indigo-500" />
          <span className="font-mono text-[11px] text-slate-600">Kilometer (KM)</span>
          <button type="button" onClick={save} disabled={saving} className="inline-flex h-[33px] items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-[11.5px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            <Save size={13} /> {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </div>
    </section>
  )
}

// 3 - Armada kurir: sinkron ke tabel users (role='kurir') agar dropdown Pilih Kurir di Kasir otomatis update
function Couriers() {
  const { outlets } = useAdmin()
  const { user } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ name: '', wa: '', base: outlets[0]?.name ?? '' })
  const [editing, setEditing] = useState(null)
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)
  const [list, setList] = useState([
    { id: 1, name: 'Budi Prasetyo', base: 'Pusat Diponegoro', wa: '081388221004', code: 'KUR-3819', zone: 'Pusat Diponegoro' },
    { id: 2, name: 'Agus Setiawan', base: 'Kaliurang Sleman', wa: '082144556677', code: 'KUR-5512', zone: 'Kaliurang Sleman' },
  ])

  useEffect(() => {
    if (DEMO || !user) return
    http.get('/admin/users').then(({ data }) => {
      const rows = (data?.data || []).filter((u) => u.role === 'kurir')
      if (rows.length) {
        setList(rows.map((u) => ({
          id: u.id,
          name: u.name,
          base: outlets[0]?.name ?? 'Outlet Pusat',
          wa: u.phone || '-',
          code: `KUR-${String(u.id).padStart(4, '0')}`,
          zone: outlets[0]?.name ?? 'Outlet Pusat',
        })))
      }
    }).catch(() => {})
  }, [user, outlets])

  const toWa62 = (v) => {
    const d = digits(v)
    if (!d) return ''
    if (d.startsWith('62')) return d
    if (d.startsWith('0')) return '62' + d.slice(1)
    return '62' + d
  }

  const add = async () => {
    const wa62 = toWa62(form.wa)
    if (!form.name.trim() || !wa62 || busy) return toast('Isi nama dan nomor WhatsApp kurir')
    if (wa62.length < 10) return toast('Nomor WhatsApp kurir minimal 9 angka setelah +62')
    if (DEMO || !user) {
      const code = `KUR-${rand4()}`
      setList([...list, { id: Date.now(), name: form.name.trim(), base: form.base, wa: wa62, code, zone: form.base }])
      setForm({ ...form, name: '', wa: '' })
      return toast(`Kurir ditambahkan, kode ${code}`)
    }
    setBusy(true)
    try {
      const slug = form.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '') || 'kurir'
      const email = `${slug}.${rand4()}@cahayalaundry.com`
      const { data } = await http.post('/admin/users', { name: form.name.trim(), email, phone: wa62, password: 'password123', role: 'kurir' })
      const u = data?.data
      setList((prev) => [...prev, { id: u.id, name: u.name, base: form.base, wa: u.phone || wa62, code: `KUR-${String(u.id).padStart(4, '0')}`, zone: form.base }])
      setForm({ ...form, name: '', wa: '' })
      toast('Kurir disimpan ke database & tersinkron ke Kasir')
    } catch (e) {
      toast(e.response?.data?.message || 'Gagal menambah kurir')
    } finally {
      setBusy(false)
    }
  }
  const copy = (c) => {
    navigator.clipboard?.writeText(c).catch(() => {})
    toast(`Kode ${c} disalin`)
  }
  const remove = async () => {
    if (!DEMO && user) {
      try {
        await http.delete(`/admin/users/${del.id}`)
      } catch {
        return toast('Gagal menghapus kurir dari database')
      }
    }
    setList(list.filter((x) => x.id !== del.id))
    toast('Kurir dihapus dari database')
    setDel(null)
  }
  return (
    <section className="card px-[22px] pb-[22px] pt-[22px]">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <Num n="3" />
          <div>
            <h2 className="text-[16px] font-bold leading-snug text-slate-900">Manajemen Armada Kurir Pengantaran</h2>
            <p className="text-[11px] leading-tight text-slate-500">Driver antar & login kurir tanpa OTP</p>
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
          {/* Format +62 sama seperti Transaksi Baru agar langsung mengarah ke WA kurir */}
          <div className="flex h-[28px] overflow-hidden rounded-lg border border-slate-300 bg-white focus-within:border-emerald-500">
            <span className="grid place-items-center border-r border-slate-200 bg-slate-50 px-2 font-mono text-[11px] font-semibold text-slate-500">+62</span>
            <input
              value={form.wa}
              onChange={(e) => {
                let v = digits(e.target.value)
                if (v.startsWith('62')) v = v.slice(2)
                else if (v.startsWith('0')) v = v.slice(1)
                setForm({ ...form, wa: v.slice(0, 13) })
              }}
              inputMode="numeric"
              placeholder="812xxxx..."
              className="h-full min-w-0 flex-1 bg-white px-2 text-[11.5px] outline-none placeholder:text-slate-400"
            />
          </div>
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
              <button type="button" onClick={() => setEditing(c)} className="h-[28px] rounded-md bg-slate-200 px-3 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-300">
                Edit
              </button>
              <button type="button" onClick={() => setDel(c)} className="h-[28px] rounded-md bg-red-50 px-3 text-[11.5px] font-semibold text-red-600 hover:bg-red-100">
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <EditModal
          key={editing.id}
          title="Edit Data Kurir"
          sub="Ubah nama, nomor WhatsApp, atau home base kurir. Kode login tidak berubah."
          initial={{ ...editing, wa: digits(editing.wa) }}
          fields={[
            { key: 'name', label: 'Nama Lengkap Kurir', type: 'text', required: true },
            { key: 'wa', label: 'No. WhatsApp Kurir', type: 'tel', required: true, min: 9 },
            { key: 'base', label: 'Home Base', type: 'select', options: outlets.map((o) => o.name) },
          ]}
          onSave={async (v) => {
            const wa62 = toWa62(v.wa)
            if (!DEMO && user) {
              try {
                await http.patch(`/admin/users/${v.id}`, { name: v.name.trim(), phone: wa62 })
              } catch {
                return toast('Gagal memperbarui data kurir di database')
              }
            }
            setList(list.map((x) => (x.id === v.id ? { ...x, name: v.name.trim(), wa: wa62, base: v.base } : x)))
            toast('Data kurir diperbarui')
          }}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDelete item={del} label="kurir" onClose={() => setDel(null)} onYes={remove} />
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