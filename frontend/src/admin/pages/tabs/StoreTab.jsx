// Tab 1 - Toko & Cabang: identitas + logo (pop up unggah), dan daftar cabang (pop up tambah cabang).
import { CheckCircle2, CloudUpload, FolderOpen, Phone, Plus, Save, Store, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import Washer from '../../components/Washer.jsx'
import { MField, Modal, ModalActions, SecHead, ShopLogo, Toggle, mInput, modalPrimary, useToast } from '../../components/ui.jsx'
import { useAdmin } from '../../store.jsx'
import { http } from '../../../services/http'
import { DEMO } from '../../../services'
import { useAuth } from '../../auth.jsx'

/** Pop up "Unggah / Ganti Logo Toko": pilih/tarik berkas, lihat berkas terpilih, lalu terapkan ke struk. */
function LogoModal({ open, onClose }) {
  const { shop, saveLogo } = useAdmin()
  const toast = useToast()
  const input = useRef(null)
  const [saving, setSaving] = useState(false)
  // Berkas yang sedang dipilih (default: logo bawaan sesuai desain)
  const [file, setFile] = useState({ name: shop.logo ? 'logo-toko-aktif.png' : 'berkah-laundry-logo.png', size: shop.logo ? 'Tersimpan' : '280 KB', res: shop.logo ? 'Aktif' : '512 × 512 px', url: shop.logo })
  const pick = (f) => {
    if (!f) return
    if (!/^image\/(png|jpe?g|svg\+xml)$/.test(f.type)) return toast('Format harus PNG, JPG, atau SVG')
    if (f.size > 2 * 1024 * 1024) return toast('Ukuran logo maksimal 2 MB')
    const size = f.size >= 1048576 ? `${(f.size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(f.size / 1024))} KB`
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = String(reader.result || '')
      const img = new Image()
      img.onload = () => {
        // Kompres ke max 256px agar ringan disimpan ke database dan sinkron ke kasir
        const max = 256
        const scale = Math.min(1, max / Math.max(img.naturalWidth || max, img.naturalHeight || max))
        const w = Math.max(1, Math.round((img.naturalWidth || max) * scale))
        const h = Math.max(1, Math.round((img.naturalHeight || max) * scale))
        const c = document.createElement('canvas')
        c.width = w; c.height = h
        c.getContext('2d').drawImage(img, 0, 0, w, h)
        const compact = f.type === 'image/svg+xml' ? dataUrl : c.toDataURL('image/png', 0.9)
        setFile({ name: f.name, size, res: `${img.naturalWidth} × ${img.naturalHeight} px`, url: compact })
      }
      img.onerror = () => setFile({ name: f.name, size, res: 'Resolusi tidak terbaca', url: dataUrl })
      img.src = dataUrl
    }
    reader.readAsDataURL(f)
  }
  return (
    <Modal open={open} onClose={onClose} width={481} labelledBy="logo-title">
      <h3 id="logo-title" className="text-[16px] font-bold leading-tight text-slate-900">Unggah / Ganti Logo Toko</h3>
      <p className="mt-1 text-[12.5px] text-slate-500">Logo {shop.name || 'toko'} tampil di header POS kasir & nota struk thermal.</p>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          pick(e.dataTransfer.files[0])
        }}
        className="mt-[20px] flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50/70 px-4 pb-[24px] pt-[24px]"
      >
        <CloudUpload size={24} className="text-indigo-600" />
        <p className="mt-3.5 text-[12.5px] font-bold text-slate-800">Tarik & lepas file logo {shop.name || 'toko'} ke sini, atau</p>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/svg+xml" className="hidden" onChange={(e) => pick(e.target.files[0])} />
        <button type="button" onClick={() => input.current?.click()} className="mt-3.5 inline-flex h-[38px] items-center gap-2 rounded-xl bg-indigo-50 px-4 text-[12.5px] font-bold text-indigo-700 hover:bg-indigo-100">
          <FolderOpen size={14} /> Jelajahi Berkas (Browse)
        </button>
        <p className="mt-[18px] text-[11.5px] text-slate-400">Mendukung format PNG, JPG, SVG (Maks. 2MB • Rasio 1:1 disarankan)</p>
      </div>

      <p className="mb-2.5 mt-[24px] text-[12.5px] font-bold text-slate-900">Berkas Logo Terpilih</p>
      <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-[15px]">
        <span className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border border-slate-200 bg-white">
          {file.url ? <img src={file.url} alt="" className="h-6 w-6 object-contain" /> : <Washer size={18} className="text-indigo-600" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-bold leading-5 text-slate-900">{file.name}</p>
          <p className="text-[11.5px] leading-4 text-slate-500">{file.empty ? file.info : `${file.size} • ${file.res}`}</p>
          {!file.empty && (
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
              <CheckCircle2 size={12} /> Siap diterapkan ke struk
            </p>
          )}
        </div>
        <button type="button" aria-label="Hapus berkas" onClick={() => setFile({ name: 'Belum ada berkas', info: 'Pilih logo terlebih dulu', url: null, empty: true })} className="text-red-500 hover:text-red-600">
          <Trash2 size={15} />
        </button>
      </div>

      <ModalActions onCancel={onClose} cancelW={145}>
        <button
          type="button"
          disabled={saving}
          onClick={async () => {
            if (file.empty) return toast('Pilih berkas logo terlebih dulu')
            setSaving(true)
            try {
              await saveLogo(file.url)
              toast('Logo toko disimpan ke database & sinkron ke kasir')
              onClose()
            } catch {
              toast('Gagal menyimpan logo toko')
            } finally {
              setSaving(false)
            }
          }}
          className={modalPrimary}
        >
          {saving ? 'Menyimpan...' : 'Simpan & Terapkan Logo'}
        </button>
      </ModalActions>
    </Modal>
  )
}

// 01 - Nama toko (langsung memengaruhi Struk) dan tombol pembuka pop up logo
function Identity() {
  const { shop, setShop } = useAdmin()
  const { user } = useAuth()
  const toast = useToast()
  const [logoOpen, setLogoOpen] = useState(false)
  const saveShopName = async (name) => {
    if (DEMO || !user || !name.trim()) return
    try {
      await http.put('/admin/settings', { outlet_name: name.trim(), outlet_address: shop.address || null })
      toast('Identitas toko disimpan ke database')
    } catch {
      toast('Gagal menyimpan identitas toko')
    }
  }
  return (
    <section className="card px-6 pb-[24px] pt-[24px]">
      <SecHead n="01" title="Identitas & Logo Toko" />
      <div className="mt-[16px] grid items-start gap-[21px] md:grid-cols-[379px_1fr]">
        <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 px-4 pb-[12px] pt-[17px]">
          <span className="grid h-[64px] w-[64px] place-items-center rounded-2xl border border-dashed border-slate-300 bg-white">
            <ShopLogo size={28} />
          </span>
          <button type="button" onClick={() => setLogoOpen(true)} className="mt-3 flex h-[45px] w-[126px] items-center gap-[7px] rounded-xl bg-indigo-600 pl-[13px] pr-1.5 text-left text-[11px] font-semibold leading-[1.45] text-white hover:bg-indigo-700">
            <Upload size={14} className="shrink-0" />
            <span className="flex-1 text-center">Upload / Ganti Logo</span>
          </button>
          <p className="mt-2 text-[10px] text-slate-500">Muncul di posisi paling atas struk</p>
        </div>
        <div className="pt-[38px]">
          <label htmlFor="shopname" className="text-[12px] font-bold text-slate-900">
            Nama Toko Laundry <span className="text-red-500">*</span>
          </label>
          <p className="mt-0.5 text-[11px] text-slate-500">Tercetak tebal tepat di bawah logo pada struk thermal 80mm dan WA notifikasi.</p>
          <div className="mt-1.5 flex gap-2">
            <input
              id="shopname"
              value={shop.name}
              onChange={(e) => setShop({ ...shop, name: e.target.value })}
              onBlur={(e) => saveShopName(e.target.value)}
              className="field h-[41px] flex-1 text-[14px] font-semibold"
            />
            {!DEMO && user && (
              <button type="button" onClick={() => saveShopName(shop.name)} className="btn-primary h-[41px] gap-1.5 rounded-xl px-4 !text-[12px]">
                <Save size={14} /> Simpan
              </button>
            )}
          </div>
        </div>
      </div>
      <LogoModal key={String(logoOpen)} open={logoOpen} onClose={() => setLogoOpen(false)} />
    </section>
  )
}

/**
 * Pop up Tambah / Edit Cabang.
 * - Semua kolom (nama, alamat, nomor WA) WAJIB terisi, kalau belum tombol simpan nonaktif.
 * - Nomor WA hanya menerima angka.
 * - `outlet` diisi = mode edit (kolom terisi data cabang), kosong = mode tambah.
 */
function BranchModal({ open, onClose, outlet, nextCode }) {
  const { outlets, setOutlets } = useAdmin()
  const toast = useToast()
  const [f, setF] = useState({ name: outlet?.name ?? '', addr: outlet?.addr === 'Alamat cabang belum diisi' ? '' : outlet?.addr ?? '', wa: (outlet?.wa ?? '').replace(/\D/g, ''), main: outlet?.main ?? false })
  const edit = Boolean(outlet)
  const valid = f.name.trim() && f.addr.trim() && f.wa.length >= 9
  const save = () => {
    if (!valid) return toast('Semua kolom wajib diisi (nomor WA minimal 9 angka)')
    const base = { name: f.name.trim(), addr: f.addr.trim(), wa: f.wa, main: f.main }
    // Hanya boleh ada satu cabang utama: bila cabang ini ditandai utama, yang lain diturunkan.
    const demote = (list) => (f.main ? list.map((o) => (o.id === outlet?.id ? o : { ...o, main: false, tag: o.main ? 'Cabang' : o.tag })) : list)
    if (edit) {
      setOutlets(demote(outlets).map((o) => (o.id === outlet.id ? { ...o, ...base, tag: f.main ? 'Cabang Utama' : o.main ? 'Cabang' : o.tag } : o)))
      toast('Data cabang diperbarui')
    } else {
      setOutlets([...demote(outlets), { id: Date.now(), code: nextCode, ...base, tag: f.main ? 'Cabang Utama' : 'Cabang Baru', closed: false }])
      toast('Cabang baru ditambahkan')
    }
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose} width={481} labelledBy="branch-title">
      <div className="flex items-start gap-4">
        <span className="grid h-[44px] w-[44px] shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
          <Store size={20} />
        </span>
        <div>
          <h3 id="branch-title" className="text-[16px] font-bold leading-tight text-slate-900">{edit ? 'Edit Data Cabang' : 'Tambah Cabang Baru'}</h3>
          <p className="mt-1 text-[12.5px] leading-[15px] text-slate-500">{edit ? 'Ubah nama, alamat, atau nomor WhatsApp CS outlet.' : 'Daftarkan outlet baru beserta nomor WhatsApp CS untuk notifikasi nota.'}</p>
        </div>
      </div>

      <div className="mt-[18px] grid grid-cols-[134px_1fr] gap-3">
        <MField label="Kode Outlet">
          <input readOnly value={outlet?.code ?? nextCode} className="h-[41px] w-full rounded-xl border border-slate-200 bg-slate-50 px-[14px] font-mono text-[12.5px] font-semibold text-indigo-600 outline-none" />
        </MField>
        <MField label="Nama Cabang / Outlet *">
          <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Cabang Gejayan" className={mInput} />
        </MField>
      </div>
      <MField label="Alamat Lengkap Outlet *" className="mt-[16px]">
        <textarea value={f.addr} onChange={(e) => setF({ ...f, addr: e.target.value })} rows={3} placeholder="Jl. Affandi No. 45, Depok, Sleman, D.I. Yogyakarta" className={`${mInput} h-[78px] resize-none py-3`} />
      </MField>
      <MField label="No. WhatsApp / CS Outlet *" className="mt-[16px]">
        <span className="relative block">
          <Phone size={14} className="pointer-events-none absolute left-[14px] top-1/2 -translate-y-1/2 text-emerald-600" />
          {/* replace(/\D/g, '') = buang semua karakter selain angka */}
          <input value={f.wa} onChange={(e) => setF({ ...f, wa: e.target.value.replace(/\D/g, '').slice(0, 15) })} inputMode="numeric" placeholder="081388224455" className={`${mInput} pl-[38px] font-mono`} />
        </span>
      </MField>
      <p className="mt-1.5 text-[10.5px] text-slate-400">Hanya angka. Digunakan untuk mengirim notifikasi nota & status cucian ke WhatsApp pelanggan.</p>

      <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-[11px] text-[12.5px] font-medium text-slate-700">
        Tandai sebagai Cabang Utama
        <Toggle on={f.main} onChange={(v) => setF({ ...f, main: v })} label="Tandai sebagai cabang utama" />
      </div>

      <ModalActions onCancel={onClose} cancelW={127}>
        <button type="button" onClick={save} disabled={!valid} className={`${modalPrimary} disabled:cursor-not-allowed disabled:opacity-50`}>
          <Save size={15} /> {edit ? 'Simpan Perubahan' : 'Simpan Cabang'}
        </button>
      </ModalActions>
    </Modal>
  )
}

/** Konfirmasi hapus cabang (pop up kecil). */
function ConfirmDelete({ outlet, onClose, onYes }) {
  return (
    <Modal open={Boolean(outlet)} onClose={onClose} width={400} labelledBy="del-title">
      <h3 id="del-title" className="text-[16px] font-bold text-slate-900">Hapus cabang ini?</h3>
      <p className="mt-2 text-[12.5px] leading-5 text-slate-500">
        <b className="text-slate-800">{outlet?.name}</b> ({outlet?.code}) akan dihapus dari daftar. Kalau hanya ingin berhenti sementara, gunakan <b>Tutup Cabang</b>.
      </p>
      <ModalActions onCancel={onClose} cancelW={106}>
        <button type="button" onClick={onYes} className="inline-flex h-[44px] flex-1 items-center justify-center rounded-xl bg-red-600 text-[14px] font-semibold text-white hover:bg-red-700">
          Ya, Hapus Cabang
        </button>
      </ModalActions>
    </Modal>
  )
}

// 03 - Daftar cabang + nomor WA CS; tiap cabang bisa di-Edit, Ditutup/Dibuka, atau Dihapus
function Branches() {
  const { outlets, setOutlets } = useAdmin()
  const toast = useToast()
  const [on, setOn] = useState(true)
  const [modal, setModal] = useState(null) // null | { outlet } -> outlet kosong = tambah baru
  const [del, setDel] = useState(null)
  const shown = on ? outlets : outlets.slice(0, 1)
  // kode berikutnya = nomor terbesar + 1 (aman walau ada cabang yang dihapus)
  const nextNum = Math.max(0, ...outlets.map((o) => Number(o.code.replace(/\D/g, '')) || 0)) + 1
  const nextCode = `OUTLET-${String(nextNum).padStart(2, '0')}`
  const toggleClosed = (o) => {
    if (o.main && !o.closed) return toast('Cabang utama tidak bisa ditutup. Jadikan cabang lain sebagai utama dulu.')
    setOutlets(outlets.map((x) => (x.id === o.id ? { ...x, closed: !x.closed } : x)))
    toast(o.closed ? `${o.name} dibuka kembali` : `${o.name} ditutup`)
  }
  const remove = () => {
    if (del.main) toast('Cabang utama tidak bisa dihapus. Jadikan cabang lain sebagai utama dulu.')
    else if (outlets.length <= 1) toast('Minimal harus ada 1 cabang')
    else {
      setOutlets(outlets.filter((x) => x.id !== del.id))
      toast('Cabang dihapus')
    }
    setDel(null)
  }
  return (
    <section className="card px-6 pb-[24px] pt-[24px]">
      <SecHead n="03" title="Pengaturan Cabang & Nomor CS Outlet" sub="Kelola multi-cabang serta kontak CS WhatsApp tiap outlet untuk notifikasi otomatis.">
        <div className="flex shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-[8px] text-[11.5px] font-semibold text-slate-700">
          Aktifkan Fitur Cabang:
          <Toggle on={on} onChange={setOn} label="Aktifkan fitur cabang" />
          <span className={`font-bold ${on ? 'text-indigo-600' : 'text-slate-400'}`}>{on ? 'Aktif' : 'Nonaktif'}</span>
        </div>
      </SecHead>

      <div className="mt-[16px] grid gap-[18px] md:grid-cols-2">
        {shown.map((o, i) => (
          <div key={o.id} className={`rounded-xl border border-slate-200 bg-slate-50 px-4 pb-[13px] pt-[16px] ${i % 2 === 0 ? 'border-l-4 border-l-indigo-600' : 'border-l-4 border-l-amber-500'} ${o.closed ? 'opacity-70' : ''}`}>
            <div className="flex items-start justify-between gap-2">
              <span className={`rounded-md px-2.5 py-[3px] font-mono text-[9.5px] font-bold ${i % 2 === 0 ? 'bg-indigo-100 text-indigo-700' : 'bg-amber-100 text-amber-800'}`}>{o.code}</span>
              <span className={`whitespace-nowrap rounded-md px-2.5 py-[3px] text-[10px] font-medium ${o.closed ? 'border border-red-200 bg-red-50 text-red-600' : o.main ? 'border border-emerald-200 bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{o.closed ? 'Ditutup' : o.tag}</span>
            </div>
            <p className="mt-1 text-[14px] font-bold text-slate-900">{o.name}</p>
            <p className="text-[11px] text-slate-500">{o.addr}</p>
            <p className="mt-3 text-[11px] font-bold text-slate-900">No. WhatsApp / CS Outlet:</p>
            <p className="mt-0.5 text-[10px] leading-[1.35] text-slate-500">Digunakan untuk mengirim notifikasi nota & status cucian ke WhatsApp pelanggan.</p>
            {/* nomor diubah lewat tombol Edit (supaya validasi wajib-isi & angka-saja tetap berlaku) */}
            <input readOnly value={o.wa} aria-label={`Nomor CS ${o.name}`} className="mt-2 h-[30px] w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-[12px] text-slate-800 outline-none" />
            <div className="mt-3 flex items-center gap-1 border-t border-slate-200 pt-2.5 text-[11.5px] font-semibold">
              <button type="button" onClick={() => setModal({ outlet: o })} className="rounded-md px-2 py-1 text-indigo-600 hover:bg-indigo-50">Edit</button>
              <button type="button" onClick={() => toggleClosed(o)} className="rounded-md px-2 py-1 text-slate-600 hover:bg-slate-200">{o.closed ? 'Buka Kembali' : 'Tutup Cabang'}</button>
              <button type="button" onClick={() => setDel(o)} className="rounded-md px-2 py-1 text-red-500 hover:bg-red-50">Hapus</button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-[18px] flex justify-end">
        <button type="button" onClick={() => setModal({ outlet: null })} disabled={!on} className="inline-flex h-[38px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-5 text-[12px] font-semibold text-indigo-700 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50">
          <Plus size={14} /> Tambah Cabang
        </button>
      </div>
      {/* key membuat form di-reset tiap kali pop up dibuka */}
      {modal && <BranchModal key={modal.outlet?.id ?? nextCode} open onClose={() => setModal(null)} outlet={modal.outlet} nextCode={nextCode} />}
      <ConfirmDelete outlet={del} onClose={() => setDel(null)} onYes={remove} />
    </section>
  )
}

export default function StoreTab() {
  return (
    <div className="space-y-[26px]">
      <Identity />
      <Branches />
    </div>
  )
}
