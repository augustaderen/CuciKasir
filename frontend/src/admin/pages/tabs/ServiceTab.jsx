// Tab 2 - Layanan & Parfum: jenis layanan, kecepatan (pop up), parfum (pop up), katalog kiloan, dan katalog satuan.
import { ChevronDown, Plus, Shirt, Weight, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { EstInput, MField, Modal, ModalActions, SecHead, Toggle, digits, mInput, modalPrimary, useToast } from '../../components/ui.jsx'
import { useAdmin } from '../../store.jsx'
import { http } from '../../../services/http'
import { DEMO } from '../../../services'
import { useAuth } from '../../auth.jsx'

// Input angka rupiah (hanya menerima digit)
const Money = ({ value, onChange, className = '', label }) => (
  <input value={value} onChange={(e) => onChange(digits(e.target.value))} inputMode="numeric" aria-label={label} className={`num-input ${className}`} />
)
const Sep = () => <span className="mx-1.5 text-[10px] text-slate-300">●</span>

// 01 - Kiloan/Satuan: minimal satu harus tetap aktif
function ServiceTypes() {
  const toast = useToast()
  const [kg, setKg] = useState(true)
  const [pcs, setPcs] = useState(true)
  const guard = (cur, other, set) => (v) => {
    if (!v && !other) return toast('Minimal 1 jenis layanan harus aktif')
    set(v)
  }
  const Card = ({ on, set, tone, icon: Icon, title, desc, other }) => (
    <div className={`flex items-center gap-3 rounded-xl border px-4 py-[16px] ${tone === 'green' ? 'border-emerald-200 bg-emerald-50/60' : 'border-indigo-200 bg-indigo-50/50'}`}>
      <span className={`grid h-[42px] w-[42px] shrink-0 place-items-center rounded-xl ${tone === 'green' ? 'bg-emerald-100 text-emerald-600' : 'bg-indigo-100 text-indigo-600'}`}>
        <Icon size={21} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-[12px] font-bold text-slate-900">
          {title}
          <span className={`rounded-sm px-1.5 py-px text-[9px] font-bold ${on ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>{on ? 'Aktif' : 'Nonaktif'}</span>
        </p>
        <p className="text-[11px] text-slate-500">{desc}</p>
      </div>
      <Toggle on={on} onChange={guard(on, other, set)} tone={tone} label={title} />
    </div>
  )
  return (
    <section className="card px-6 pb-[24px] pt-[27px]">
      <SecHead n="01" title="Jenis Layanan Utama" sub="Pilihan metode hitung di kasir. Wajib minimal 1 jenis layanan harus selalu aktif.">
        <span className="rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-[10.5px] font-semibold text-indigo-700">Wajib Min. 1 Aktif</span>
      </SecHead>
      <div className="mt-[18px] grid gap-[18px] md:grid-cols-2">
        <Card on={kg} set={setKg} other={pcs} tone="indigo" icon={Weight} title="Layanan Kiloan" desc="Hitungan tarif penimbangan per kilogram (Kg)" />
        <Card on={pcs} set={setPcs} other={kg} tone="green" icon={Shirt} title="Layanan Satuan" desc="Hitungan tarif per pcs/satuan item/lembar" />
      </div>
    </section>
  )
}

/** Pop up "Tambah Kecepatan Layanan": nama, estimasi (jam/hari), biaya tambahan, dan label penanda struk. */
function SpeedModal({ open, onClose, onSave }) {
  const toast = useToast()
  const [f, setF] = useState({ name: '', num: '', unit: 'Jam', fee: '', label: '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = () => {
    if (!f.name.trim()) return toast('Nama kecepatan wajib diisi')
    if (!Number(f.num)) return toast('Isi estimasi selesai (angka)')
    onSave({ id: Date.now(), name: f.name.trim(), est: `Selesai dalam ${f.num} ${f.unit.toLowerCase()}`, fee: f.fee || '0', label: f.label })
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} width={462} labelledBy="speed-title">
      <h3 id="speed-title" className="text-[16px] font-bold leading-tight text-slate-900">Tambah Kecepatan Layanan</h3>
      <p className="mt-1 max-w-[380px] text-[12.5px] leading-[15px] text-slate-500">Atur pilihan durasi pengerjaan cucian dan biaya tambahan (surcharge).</p>

      <MField label="Nama Kecepatan Layanan" className="mt-[17px] block">
        <input value={f.name} onChange={set('name')} placeholder="Super Kilat (3 Jam)" className={`${mInput} h-[42px]`} />
      </MField>
      <div className="mt-[17px] grid grid-cols-2 gap-3">
        <MField label="Estimasi Selesai">
          <span className="relative flex h-[42px] items-center rounded-xl border border-slate-200 bg-slate-50 focus-within:border-indigo-400 focus-within:bg-white">
            <input value={f.num} onChange={(e) => setF({ ...f, num: digits(e.target.value) })} inputMode="numeric" placeholder="3" className="h-full w-full rounded-xl bg-transparent px-[14px] text-[12.5px] outline-none" />
            <select value={f.unit} onChange={set('unit')} aria-label="Satuan waktu" className="h-full appearance-none rounded-xl bg-transparent pl-2 pr-7 text-[12px] text-slate-600 outline-none">
              <option>Jam</option>
              <option>Hari</option>
            </select>
            <ChevronDown size={12} className="pointer-events-none absolute right-3 text-slate-500" />
          </span>
        </MField>
        <MField label="Biaya Tambahan (+Rp / Transaksi)">
          <span className="flex h-[42px] items-center rounded-xl border border-slate-200 bg-slate-50 px-[14px] text-[12.5px] text-slate-800 focus-within:border-indigo-400 focus-within:bg-white">
            Rp&nbsp;
            <input value={f.fee ? Number(f.fee).toLocaleString('id-ID') : ''} onChange={(e) => setF({ ...f, fee: digits(e.target.value) })} inputMode="numeric" placeholder="50.000" aria-label="Biaya tambahan" className="w-full bg-transparent outline-none" />
          </span>
        </MField>
      </div>
      <MField label="Label Penanda Struk & Produksi" className="mt-[17px] block">
        <input value={f.label} onChange={set('label')} placeholder="* VIP 3 Jam • Prioritas Produksi Khusus" className={`${mInput} h-[42px]`} />
      </MField>

      <ModalActions onCancel={onClose} cancelW={106}>
        <button type="button" onClick={save} className={modalPrimary}>
          Simpan Kecepatan
        </button>
      </ModalActions>
    </Modal>
  )
}

// 02 - Tabel kecepatan layanan (Edit nama, ubah biaya, Hapus; baris default tidak bisa dihapus)
function Speeds() {
  const toast = useToast()
  const [rows, setRows] = useState([
    { id: 1, name: 'Reguler (Standard - 3 Hari)', est: 'Default', fee: '0', def: true },
    { id: 2, name: 'Kilat (24 Jam)', est: 'Selesai 1 hari kerja', fee: '15000' },
    { id: 3, name: 'Express (12 Jam)', est: 'Selesai dalam 12 jam', fee: '25000' },
    { id: 4, name: 'Super Express (6 Jam)', est: 'Prioritas jalur cepat', fee: '40000' },
  ])
  const [edit, setEdit] = useState(null)
  const [open, setOpen] = useState(false)
  const upd = (id, patch) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...patch } : x)))
  const COLS = 'grid-cols-[442fr_195fr_323fr_219fr]'
  return (
    <section className="card px-6 pb-[24px] pt-[27px]">
      <SecHead n="02" title="Kecepatan Layanan (Dropdown Kasir)" sub="Muncul sebagai pilihan dropdown di kasir. Harga boleh Rp 0, minimal harus tersedia 1 kecepatan layanan.">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn-primary h-[28px] gap-1.5 rounded-lg px-3.5 !text-[12px]"
        >
          <Plus size={13} strokeWidth={2.6} /> Tambah Kecepatan
        </button>
      </SecHead>
      <div className="mt-[14px] overflow-x-auto">
        <div className="min-w-[640px]">
          <div className={`grid ${COLS} items-center border-b border-slate-200 bg-slate-100/60 py-[8px] text-left text-[12px] font-semibold text-slate-600`}>
            <span className="pl-[129px]">Nama Kecepatan</span>
            <span className="pl-[14px]">Estimasi & Status</span>
            <span>Biaya Tambahan</span>
            <span className="pl-[65px]">Aksi</span>
          </div>
          {rows.map((r) => (
            <div key={r.id} className={`grid ${COLS} items-center border-b border-slate-100 py-[14px] last:border-b-0`}>
              <div className="pl-[109px]">
                {edit === r.id ? (
                  <input autoFocus value={r.name} onChange={(e) => upd(r.id, { name: e.target.value })} onBlur={() => { setEdit(null); toast('Kecepatan layanan berhasil diperbarui') }} onKeyDown={(e) => e.key === 'Enter' && (setEdit(null), toast('Kecepatan layanan berhasil diperbarui'))} className="h-[34px] w-full rounded-lg border border-indigo-400 px-2.5 text-[13.5px] font-bold outline-none ring-2 ring-indigo-100" />
                ) : (
                  <span className="text-[12px] font-semibold text-slate-900">{r.name}</span>
                )}
              </div>
              <div>
                {r.def ? <span className="rounded-sm bg-indigo-100 px-2 py-[3px] font-mono text-[9.5px] font-bold text-indigo-700">Default</span> : <span className="text-[11px] text-slate-500">{r.est}</span>}
              </div>
              <div className="flex items-center gap-1.5 pl-[36px] text-[11px] text-slate-400">
                + Rp
                <Money value={r.fee} onChange={(v) => upd(r.id, { fee: v })} label={`Biaya ${r.name}`} className="h-[26px] w-[95px] !text-[11px]" />
                <span className="text-[10px]">/ transaksi</span>
              </div>
              <div className="flex items-center justify-center text-[11.5px] font-medium">
                <button type="button" onClick={() => setEdit(r.id)} className="text-indigo-600 hover:underline">
                  Edit
                </button>
                <Sep />
                <button
                  type="button"
                  disabled={r.def}
                  onClick={() => {
                    if (rows.length <= 1) return toast('Minimal 1 kecepatan layanan harus tersedia')
                    setRows(rows.filter((x) => x.id !== r.id))
                  }}
                  className="text-red-500 hover:underline disabled:cursor-not-allowed disabled:text-slate-300 disabled:no-underline"
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <SpeedModal key={String(open)} open={open} onClose={() => setOpen(false)} onSave={(row) => { setRows([...rows, row]); toast('Kecepatan layanan ditambahkan') }} />
    </section>
  )
}

/** Pop up "Tambah Varian Aroma Parfum": nama aroma + kategori/karakter (jadi label kecil di kartu). */
function PerfumeModal({ open, onClose, onSave }) {
  const toast = useToast()
  const [f, setF] = useState({ name: '', cat: '' })
  const save = () => {
    if (!f.name.trim()) return toast('Nama aroma wajib diisi')
    onSave({ id: Date.now(), tag: f.cat.trim() || 'Aroma Baru', tone: 'slate', name: f.name.trim(), fee: '0' })
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} width={462} labelledBy="perfume-title">
      <h3 id="perfume-title" className="text-[16px] font-bold leading-tight text-slate-900">Tambah Varian Aroma Parfum</h3>
      <p className="mt-1 text-[12.5px] leading-[15px] text-slate-500">Daftar aroma wangi dan biaya tambahan (bisa Rp 0) untuk kasir.</p>
      <MField label="Nama Aroma Parfum" className="mt-[17px] block">
        <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Sakura Blossom" className={`${mInput} h-[42px]`} />
      </MField>
      <MField label="Kategori / Karakter Aroma" className="mt-[17px] block">
        <input value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })} placeholder="Aroma Bunga Lembut Segar Tahan Lama" className={`${mInput} h-[42px]`} />
      </MField>
      <ModalActions onCancel={onClose} cancelW={106}>
        <button type="button" onClick={save} className={modalPrimary}>
          Simpan Aroma Parfum
        </button>
      </ModalActions>
    </Modal>
  )
}

// 03 - Kartu pilihan parfum; bisa dinonaktifkan total lewat toggle
function Perfumes() {
  const [on, setOn] = useState(true)
  const [open, setOpen] = useState(false)
  const toast = useToast()
  const [list, setList] = useState([
    { id: 1, tag: 'Default • Terpopuler', tone: 'indigo', name: 'Ocean Fresh', fee: '0' },
    { id: 2, tag: 'Aroma Bunga', tone: 'slate', name: 'Lavender Pure', fee: '0' },
    { id: 3, tag: 'Aroma Lembut', tone: 'slate', name: 'Akasia Soft', fee: '0' },
    { id: 4, tag: 'Bebas Alergi', tone: 'green', name: 'Tanpa Parfum / Non-Aroma', fee: '0' },
  ])
  const tone = { indigo: 'bg-indigo-100 text-indigo-700', slate: 'bg-slate-100 text-slate-500', green: 'bg-emerald-50 text-emerald-700' }
  return (
    <section className="card px-6 pb-[24px] pt-[27px]">
      <SecHead n="03" title="Pilihan Parfum" sub="Daftar aroma wangi dan biaya tambahan (bisa Rp 0). Dapat dinonaktifkan secara total.">
        <div className="flex shrink-0 items-center gap-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-[7px] text-[11px] font-semibold leading-tight text-slate-700">
            <span className="w-[96px]">Aktifkan Pilihan Parfum:</span>
            <Toggle on={on} onChange={setOn} label="Aktifkan pilihan parfum" />
            <span className={`font-bold ${on ? 'text-indigo-600' : 'text-slate-400'}`}>{on ? 'Aktif' : 'Mati'}</span>
          </div>
          <button type="button" onClick={() => setOpen(true)} className="inline-flex h-[44px] w-[136px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-2 text-center text-[11.5px] font-semibold leading-tight text-indigo-700 hover:bg-slate-200">
            <Plus size={14} className="shrink-0" /> Tambah Aroma Parfum
          </button>
        </div>
      </SecHead>
      <div className={`mt-[16px] grid gap-[13px] sm:grid-cols-2 xl:grid-cols-4 ${on ? '' : 'pointer-events-none opacity-50'}`}>
        {list.map((a, i) => (
          <div key={a.id} className={`rounded-xl border px-3.5 pb-3.5 pt-3 ${i === 0 ? 'border-indigo-200 bg-indigo-50/50' : 'border-slate-200 bg-slate-50/60'}`}>
            <div className="flex items-center justify-between">
              <span className={`max-w-[75%] truncate rounded-sm px-2 py-[3px] text-[9px] font-semibold ${tone[a.tone]}`}>{a.tag}</span>
              <button type="button" aria-label={`Hapus ${a.name}`} onClick={() => list.length > 1 && setList(list.filter((x) => x.id !== a.id))} className="text-slate-400 hover:text-red-500">
                <X size={14} />
              </button>
            </div>
            <p className="mt-[16px] pl-3 text-[12px] font-bold text-slate-900">{a.name}</p>
            <div className="mt-[14px] flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
              Biaya: Rp
              <Money value={a.fee} onChange={(v) => setList(list.map((x) => (x.id === a.id ? { ...x, fee: v } : x)))} label={`Biaya ${a.name}`} className="h-[28px] w-[63px] bg-white !text-[13px]" />
            </div>
          </div>
        ))}
      </div>
      <PerfumeModal key={String(open)} open={open} onClose={() => setOpen(false)} onSave={(a) => { setList([...list, a]); toast('Aroma parfum ditambahkan') }} />
    </section>
  )
}

// 04 - Tarif per kg; harga baris pertama ikut tampil di Pratinjau Struk
/** Pop up "Tambah Paket Layanan Kiloan": semua kolom wajib diisi sebelum bisa disimpan. */
function KiloanModal({ open, onClose, onSave }) {
  const toast = useToast()
  const [f, setF] = useState({ name: '', price: '', min: '', num: '', unit: 'Hari', desc: '' })
  const save = () => {
    if (!f.name.trim() || !f.price || !f.min || !f.num || !f.desc.trim()) return toast('Lengkapi semua kolom terlebih dulu')
    onSave({ id: Date.now(), name: f.name.trim(), desc: f.desc.trim(), price: Number(f.price), min: f.min, est: `${f.num} ${f.unit}` })
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} width={400} labelledBy="kilo-title">
      <h3 id="kilo-title" className="text-[16px] font-bold leading-tight text-slate-900">Tambah Paket Layanan Kiloan</h3>
      <MField label="Nama Layanan Kiloan" className="mt-[18px] block">
        <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Cuci Komplit Express" className={`${mInput} h-[42px]`} />
      </MField>
      <div className="mt-[14px] grid grid-cols-2 gap-3">
        <MField label="Tarif per Kilogram (Kg)">
          <span className="flex h-[42px] items-center rounded-xl border border-slate-200 bg-slate-50 px-[14px] text-[14px] focus-within:border-indigo-400 focus-within:bg-white">
            Rp&nbsp;
            <input value={f.price ? Number(f.price).toLocaleString('id-ID') : ''} onChange={(e) => setF({ ...f, price: digits(e.target.value) })} inputMode="numeric" placeholder="10.000" className="w-full bg-transparent outline-none placeholder:text-slate-400" />
          </span>
        </MField>
        <MField label="Minimal Berat Penimbangan">
          <span className="flex h-[42px] items-center rounded-xl border border-slate-200 bg-slate-50 px-[14px] text-[14px] focus-within:border-indigo-400 focus-within:bg-white">
            <input value={f.min} onChange={(e) => setF({ ...f, min: e.target.value.replace(/[^\d.,]/g, '') })} inputMode="decimal" placeholder="3.0" className="w-full bg-transparent outline-none placeholder:text-slate-400" />
            kg
          </span>
        </MField>
      </div>
      <MField label="Estimasi Pengerjaan Standar" className="mt-[14px] block">
        <EstInput num={f.num} unit={f.unit} onNum={(v) => setF({ ...f, num: v })} onUnit={(v) => setF({ ...f, unit: v })} />
      </MField>
      <MField label="Deskripsi Layanan" className="mt-[14px] block">
        <input value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} placeholder="Cuci bersih, pengering steril, setrika uap, lipat rapi" className={`${mInput} h-[42px]`} />
      </MField>
      <ModalActions onCancel={onClose} cancelW={106}>
        <button type="button" onClick={save} className={modalPrimary}>
          Simpan Paket Kiloan
        </button>
      </ModalActions>
    </Modal>
  )
}

function KiloanCatalog() {
  const { kiloan, setKiloan } = useAdmin()
  const { user } = useAuth()
  const toast = useToast()
  const [edit, setEdit] = useState(null)
  const [open, setOpen] = useState(false)

  const syncService = async (s) => {
    if (DEMO || !user) return
    try {
      await http.put(`/admin/services/${s.id}`, { name: s.name, price: Number(s.price) || 0, unit: 'kg' })
      toast('Layanan kiloan disimpan ke database')
    } catch {
      toast('Gagal menyimpan perubahan layanan')
    }
  }

  const addService = async (row) => {
    if (!DEMO && user) {
      try {
        const { data } = await http.post('/admin/services', { category_id: 1, name: row.name, price: Number(row.price) || 0, unit: 'kg' })
        const p = data?.data
        setKiloan([...kiloan, { id: p.id, name: p.name, desc: row.desc || 'Cuci Kiloan', price: Number(p.price) }])
        return toast('Paket kiloan disimpan ke database')
      } catch {
        return toast('Gagal menambahkan layanan ke database')
      }
    }
    setKiloan([...kiloan, row])
    toast('Paket kiloan ditambahkan')
  }

  const removeService = async (id) => {
    if (kiloan.length <= 1) return toast('Minimal 1 layanan kiloan harus aktif')
    if (!DEMO && user) {
      try {
        await http.delete(`/admin/services/${id}`)
      } catch {
        return toast('Gagal menghapus layanan dari database')
      }
    }
    setKiloan(kiloan.filter((x) => x.id !== id))
    toast('Layanan kiloan dihapus')
  }

  return (
    <section className="card px-6 pb-[24px] pt-[27px]">
      <SecHead n="04" title="Katalog Layanan Kiloan (Per KG)" sub="Tarif per kilogram (kg). Wajib minimal 1 layanan aktif.">
        <button type="button" onClick={() => setOpen(true)} className="btn-primary h-[28px] gap-1.5 rounded-lg px-3.5 !text-[12px]">
          <Plus size={13} strokeWidth={2.6} /> Tambah Layanan Kiloan
        </button>
      </SecHead>
      <div className="mt-[16px] space-y-2.5">
        {kiloan.map((s) => (
          <div key={s.id} className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 py-[17px] pl-[14px] pr-[16px]">
            <div className="min-w-0">
              {edit === s.id ? (
                <input autoFocus value={s.name} onChange={(e) => setKiloan(kiloan.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)))} onBlur={() => { setEdit(null); syncService(s) }} onKeyDown={(e) => e.key === 'Enter' && (setEdit(null), syncService(s))} className="h-[30px] w-[360px] max-w-full rounded-md border border-indigo-400 px-2 text-[13.5px] font-bold outline-none" />
              ) : (
                <p className="pl-[13px] text-[12px] font-bold text-slate-900">{s.name}</p>
              )}
              <p className="mt-1.5 pl-[1px] text-[11px] text-slate-600">{s.desc}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-[12.5px] text-slate-500">
              <span className="text-slate-400">Rp</span>
              <input
                value={s.price}
                onChange={(e) => setKiloan(kiloan.map((x) => (x.id === s.id ? { ...x, price: Number(digits(e.target.value)) || 0 } : x)))}
                onBlur={() => syncService(s)}
                inputMode="numeric"
                aria-label={`Tarif ${s.name}`}
                className="h-[41px] w-[96px] rounded-lg border border-slate-200 bg-white text-center font-mono text-[17px] font-bold text-indigo-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              /kg
              <button type="button" onClick={() => setEdit(s.id)} className="ml-1 font-mono text-[13px] font-bold text-indigo-600 hover:underline">
                Edit
              </button>
              <span className="text-[9px] text-slate-300">●</span>
              <button
                type="button"
                onClick={() => removeService(s.id)}
                className="font-mono text-[13px] font-bold text-red-500 hover:underline"
              >
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>
      <KiloanModal key={String(open)} open={open} onClose={() => setOpen(false)} onSave={addService} />
    </section>
  )
}

// 05 - Katalog satuan per kategori (Outer, Perlengkapan Tidur, Rumah)
/** Pop up "Tambah Kategori Layanan Satuan": nama, estimasi, dan deskripsi prosedur (semua wajib). */
function SatuanModal({ open, onClose, onSave }) {
  const toast = useToast()
  const [f, setF] = useState({ name: '', num: '', unit: 'Hari', desc: '' })
  const save = () => {
    if (!f.name.trim() || !f.num || !f.desc.trim()) return toast('Lengkapi semua kolom terlebih dulu')
    onSave({ id: Date.now(), name: f.name.trim(), unit: `Est. ${f.num} ${f.unit}`, items: f.desc.trim(), p: ['0', '0', '0'] })
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} width={400} labelledBy="satuan-title">
      <h3 id="satuan-title" className="text-[16px] font-bold leading-tight text-slate-900">Tambah Kategori Layanan Satuan</h3>
      <MField label="Nama Kategori Satuan" className="mt-[18px] block">
        <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Sepatu & Tas (Sneaker Care)" className={`${mInput} h-[42px]`} />
      </MField>
      <MField label="Estimasi Pengerjaan" className="mt-[14px] block">
        <EstInput num={f.num} unit={f.unit} onNum={(v) => setF({ ...f, num: v })} onUnit={(v) => setF({ ...f, unit: v })} />
      </MField>
      <MField label="Deskripsi Prosedur Perawatan" className="mt-[14px] block">
        <input value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} placeholder="Deep cleaning bahan canvas, suede, leather, unyellowing" className={`${mInput} h-[42px]`} />
      </MField>
      <ModalActions onCancel={onClose} cancelW={106}>
        <button type="button" onClick={save} className={modalPrimary}>
          Simpan Kategori Satuan
        </button>
      </ModalActions>
    </Modal>
  )
}

function PcsCatalog() {
  const { user } = useAuth()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [cats, setCats] = useState([
    { id: 1, name: 'Pakaian Luar / Outer', unit: 'Per Pcs', items: 'Jas, Blazer, Jaket, Gaun', p: ['20000', '18000', '12000'] },
    { id: 2, name: 'Perlengkapan Tidur', unit: 'Per Lembar', items: 'Bedcover, Selimut, Sprei, Bantal', p: ['25000', '20000', '15000'] },
    { id: 3, name: 'Perlengkapan Rumah', unit: 'Per M²', items: 'Gorden, Tirai, Karpet, Taplak', p: ['20000', '15000', '10000'] },
  ])
  const labels = ['Cuci Komplit (Rp)', 'Cuci Kering (Rp)', 'Setrika Saja (Rp)']

  useEffect(() => {
    if (DEMO || !user) return
    http.get('/services').then(({ data }) => {
      const list = (data?.data || []).filter((p) => (p.unit || 'kg') !== 'kg')
      if (list.length) {
        setCats(list.map((p) => ({
          id: p.id,
          name: p.name,
          unit: `Per ${p.unit || 'pcs'}`,
          items: p.category?.name || 'Layanan Satuan',
          p: [String(Math.round(Number(p.price || 0))), String(Math.round(Number(p.price || 0) * 0.8)), String(Math.round(Number(p.price || 0) * 0.6))],
        })))
      }
    }).catch(() => {})
  }, [user])

  const syncPcsPrice = async (c) => {
    if (DEMO || !user) return
    try {
      await http.put(`/admin/services/${c.id}`, { name: c.name, price: Number(c.p[0]) || 0, unit: 'pcs' })
      toast('Tarif layanan satuan disimpan ke database')
    } catch {
      toast('Gagal menyimpan tarif layanan satuan')
    }
  }

  const addPcs = async (c) => {
    if (!DEMO && user) {
      try {
        const { data } = await http.post('/admin/services', { category_id: 2, name: c.name, price: Number(c.p?.[0]) || 15000, unit: 'pcs' })
        const p = data?.data
        setCats([...cats, { id: p.id, name: p.name, unit: 'Per pcs', items: c.items || 'Layanan Satuan', p: [String(Math.round(Number(p.price))), String(Math.round(Number(p.price) * 0.8)), String(Math.round(Number(p.price) * 0.6))] }])
        return toast('Layanan satuan disimpan ke database')
      } catch {
        return toast('Gagal menambahkan layanan satuan ke database')
      }
    }
    setCats([...cats, c])
    toast('Kategori satuan ditambahkan')
  }

  const removePcs = async (id) => {
    if (cats.length <= 1) return toast('Minimal 1 layanan satuan harus aktif')
    if (!DEMO && user) {
      try {
        await http.delete(`/admin/services/${id}`)
      } catch {
        return toast('Gagal menghapus layanan satuan dari database')
      }
    }
    setCats(cats.filter((x) => x.id !== id))
    toast('Layanan satuan dihapus')
  }

  return (
    <section className="card px-6 pb-[24px] pt-[26px]">
      <SecHead n="05" title="Katalog Layanan Satuan">
        <button type="button" onClick={() => setOpen(true)} className="btn-primary h-[28px] gap-1.5 rounded-lg px-3.5 !text-[12px]">
          <Plus size={13} strokeWidth={2.6} /> Tambah Kategori Satuan
        </button>
      </SecHead>
      <div className="mt-[16px] space-y-4">
        {cats.map((c) => (
          <div key={c.id} className="rounded-xl border border-slate-200 bg-slate-50 px-[15px] pb-[18px] pt-[14px]">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[14px] font-bold text-slate-900">
                  {c.name} <span className="ml-1 text-[10.5px] font-medium text-slate-400">• {c.unit}</span>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">{c.items}</p>
              </div>
              <div className="flex items-center text-[11.5px] font-medium">
                <button type="button" onClick={() => syncPcsPrice(c)} className="text-indigo-600 hover:underline">
                  Simpan
                </button>
                <Sep />
                <button type="button" onClick={() => removePcs(c.id)} className="text-red-500 hover:underline">
                  Hapus
                </button>
              </div>
            </div>
            <div className="mt-[22px] grid gap-3 md:grid-cols-3">
              {labels.map((l, i) => (
                <label key={l} className="block rounded-lg border border-slate-200 bg-white px-3 pb-2.5 pt-2.5">
                  <span className="text-[11px] text-slate-800">{l}</span>
                  <span className="mt-2 flex items-center gap-2 text-[10.5px] text-slate-400">
                    Rp
                    <input
                      value={c.p[i]}
                      onChange={(e) => setCats(cats.map((x) => (x.id === c.id ? { ...x, p: x.p.map((v, j) => (j === i ? digits(e.target.value) : v)) } : x)))}
                      onBlur={() => i === 0 && syncPcsPrice(c)}
                      inputMode="numeric"
                      className="h-[34px] min-w-0 flex-1 rounded-sm border-2 border-slate-500 bg-white px-2 font-mono text-[11px] font-bold text-indigo-700 outline-none focus:border-indigo-500"
                    />
                  </span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
      <SatuanModal key={String(open)} open={open} onClose={() => setOpen(false)} onSave={addPcs} />
    </section>
  )
}

// Susunan lima section tab 2
export default function ServiceTab() {
  return (
    <div className="space-y-[26px]">
      <ServiceTypes />
      <Speeds />
      <Perfumes />
      <KiloanCatalog />
      <PcsCatalog />
    </div>
  )
}
