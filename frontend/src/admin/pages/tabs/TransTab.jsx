// Tab 3 - Transaksi & Ongkir: metode pengambilan, tarif ongkir, tipe transaksi, metode bayar, dan diskon/promo.
import { Banknote, CheckCircle2, ClipboardList, Info, Pencil, QrCode, Store, Trash2, Truck, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { SecHead, Toggle, useToast, digits, Modal, MField, mInput, ModalActions, modalPrimary } from '../../components/ui.jsx'
import { useAdmin } from '../../store.jsx'

/** Judul section: memakai SecHead yang sama dengan tab 1 & 2 supaya tampilannya seragam (badge nomor + jarak rapi). */
function Head({ n, title, sub, right }) {
  return (
    <SecHead n={n} title={title} sub={sub}>
      {right}
    </SecHead>
  )
}
const Must = () => <span className="shrink-0 rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold tracking-wide text-amber-800">WAJIB MIN. 1 AKTIF</span>

// 01 - Metode pengambilan: minimal satu aktif (tersimpan otomatis ke DB)
function Pickup() {
  const { uiConfig, saveUiConfig } = useAdmin()
  const toast = useToast()
  const tc = uiConfig?.trans_config || {}
  const a = tc.pickupOutlet ?? true
  const b = tc.pickupCourier ?? true
  const update = (key, other) => async (v) => {
    if (!v && !other) return toast('Minimal 1 opsi pengambilan harus aktif')
    try {
      await saveUiConfig({ trans_config: { [key]: v } })
      toast('Pengaturan metode pengambilan disimpan')
    } catch {
      toast('Gagal menyimpan perubahan')
    }
  }
  return (
    <section className="card px-[25px] pb-[24px] pt-[22px]">
      <Head n="01" title="Metode Pengambilan Pakaian" sub="Pilihan serah-terima cucian bagi pelanggan. Wajib minimal 1 opsi aktif." right={<Must />} />
      <div className="mt-[18px] grid gap-[18px] md:grid-cols-2">
        {[
          { on: a, set: update('pickupOutlet', b), icon: Store, t: 'Ambil di Outlet', m: 'Self-Pickup Counter', d: 'Pelanggan menyerahkan dan mengambil pakaian secara mandiri langsung di meja kasir outlet utama atau cabang.' },
          { on: b, set: update('pickupCourier', a), icon: Truck, t: 'Antar Kurir', m: 'Door-to-Door Delivery', d: 'Layanan penjemputan dan pengantaran laundry ke alamat rumah atau kantor pelanggan oleh armada kurir internal.' },
        ].map((x) => (
          <div key={x.t} className="rounded-xl border border-slate-200 bg-slate-50 px-[19px] pb-[18px] pt-[16px]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <x.icon size={18} className="text-slate-600" />
                <div className="leading-5">
                  <p className="text-[13px] text-slate-800">{x.t}</p>
                  <p className="font-mono text-[13px] text-slate-700">{x.m}</p>
                </div>
              </div>
              <Toggle on={x.on} onChange={x.set} tone="green" label={x.t} />
            </div>
            <p className="mt-3.5 text-[13px] leading-5 text-slate-800">{x.d}</p>
          </div>
        ))}
      </div>
      <div className="mt-[16px] flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-[14px] text-[13px] leading-5 text-slate-800">
        <Info size={16} className="shrink-0 text-slate-600" />
        <p>Kedua opsi dapat diaktifkan bersamaan atau salah satu saja. Tidak dapat dinonaktifkan keduanya sekaligus.</p>
      </div>
    </section>
  )
}

// 02 - Tarif ongkir per KM (tersimpan ke DB saat selesai edit)
function Shipping() {
  const { uiConfig, saveUiConfig } = useAdmin()
  const toast = useToast()
  const tc = uiConfig?.trans_config || {}
  const [rate, setRate] = useState(String(tc.shippingRate ?? '2500'))
  const [min, setMin] = useState(String(tc.freeShipMin ?? '100000'))
  useEffect(() => {
    if (tc.shippingRate != null) setRate(String(tc.shippingRate))
    if (tc.freeShipMin != null) setMin(String(tc.freeShipMin))
  }, [tc.shippingRate, tc.freeShipMin])
  const persist = async (patch) => {
    try {
      await saveUiConfig({ trans_config: patch })
      toast('Pengaturan ongkir disimpan')
    } catch {
      toast('Gagal menyimpan ongkir')
    }
  }
  return (
    <section className="card px-[25px] pb-[24px] pt-[22px]">
      <Head n="02" title="Tarif & Pengaturan Ongkos Kirim Kurir" sub="Berlaku otomatis saat kasir memilih metode Antar Kurir di kasir." />
      <div className="mt-[16px] rounded-xl border border-slate-200 bg-slate-50 px-[15px] pb-[12px] pt-[16px]">
        <label htmlFor="rate" className="text-[13px] text-slate-800">
          Tarif Ongkir / KM
        </label>
        <div className="mt-2.5 flex items-center gap-3 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-[9px]">
          <span className="text-[13px] font-medium text-slate-800">Rp</span>
          <input id="rate" value={rate} onChange={(e) => setRate(digits(e.target.value))} onBlur={() => persist({ shippingRate: rate })} inputMode="numeric" className="h-[34px] min-w-0 flex-1 border-2 border-slate-600 bg-white px-3 text-[13px] text-slate-900 outline-none" />
          <span className="text-[13px] font-medium text-slate-800">/ KM</span>
        </div>
        <p className="mt-2 text-[11px] text-slate-700">Dikalikan langsung dengan jarak tempuh (KM)</p>
      </div>
      <div className="mt-[16px] flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-[18px] pb-[16px] pt-[14px]">
        <div className="text-[13px] leading-5 text-slate-800">
          <p className="flex items-center gap-2.5">
            <span className="font-bold">Kebijakan Gratis Ongkir (Free Delivery)</span>
            <span className="rounded-md bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-700">AKTIF</span>
          </p>
          <p className="mt-1">Otomatis gratis ongkir jika total tagihan cucian &gt;= batas minimal belanja transaksi di bawah:</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="text-right text-[13px] font-semibold leading-tight text-slate-800">
            Min:
            <br />
            Rp
          </span>
          <input value={min} onChange={(e) => setMin(digits(e.target.value))} onBlur={() => persist({ freeShipMin: min })} inputMode="numeric" aria-label="Minimal belanja gratis ongkir" className="h-[39px] w-[130px] rounded-lg border border-slate-300 bg-white text-center text-[13px] text-slate-900 outline-none focus:border-indigo-500" />
        </div>
      </div>
    </section>
  )
}

// 03 - Bayar sekarang / bayar nanti (COD): minimal satu aktif (tersimpan otomatis ke DB)
function PayType() {
  const { uiConfig, saveUiConfig } = useAdmin()
  const toast = useToast()
  const tc = uiConfig?.trans_config || {}
  const a = tc.payNow ?? true
  const b = tc.payLater ?? true
  const update = (key, other) => async (v) => {
    if (!v && !other) return toast('Minimal 1 tipe transaksi harus aktif')
    try {
      await saveUiConfig({ trans_config: { [key]: v } })
      toast('Pengaturan tipe pembayaran disimpan')
    } catch {
      toast('Gagal menyimpan perubahan')
    }
  }
  return (
    <section className="card px-[25px] pb-[24px] pt-[22px]">
      <Head n="03" title="Tipe Transaksi Pembayaran" sub="Kebijakan waktu pelunasan nota cucian. Wajib minimal 1 tipe aktif." right={<Must />} />
      <div className="mt-[18px] grid items-start gap-[18px] md:grid-cols-2">
        {[
          { on: a, set: update('payNow', b), tone: 'bg-emerald-100 text-emerald-600', icon: CheckCircle2, t: 'Bayar Sekarang (Lunas di Muka)', s: 'STATUS NOTA: LUNAS', sc: 'text-emerald-700', d: 'Pelanggan langsung melunasi tagihan saat nota dibuat di kasir. Nota thermal mencantumkan lunas dan QRIS / Cash receipt.', f: 'Direkomendasikan untuk transaksi pelanggan walk-in & express.' },
          { on: b, set: update('payLater', a), tone: 'bg-amber-100 text-amber-600', icon: ClipboardList, t: 'Bayar Nanti (Saat Ambil / COD)', s: 'STATUS NOTA: BELUM LUNAS', sc: 'text-amber-700', d: 'Pelanggan membayar saat cucian selesai diambil atau saat diantar kurir ke lokasi. Kasir menerima tagihan saat serah terima.', f: 'Mendukung pengiriman WhatsApp invoice reminder otomatis.' },
        ].map((x) => (
          <div key={x.t} className="rounded-xl border border-slate-200 bg-slate-50 px-[15px] pb-[14px] pt-[16px]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className={`grid h-[36px] w-[36px] place-items-center rounded-lg ${x.tone}`}>
                  <x.icon size={19} />
                </span>
                <div className="leading-5">
                  <p className="text-[13px] text-slate-800">{x.t}</p>
                  <p className={`font-mono text-[13px] font-bold ${x.sc}`}>{x.s}</p>
                </div>
              </div>
              <Toggle on={x.on} onChange={x.set} tone="green" label={x.t} />
            </div>
            <p className="mt-3.5 pl-[3px] text-[13px] leading-5 text-slate-800">{x.d}</p>
            <p className="mt-3 border-t border-slate-200 pt-3 text-[13px] leading-5 text-slate-500">{x.f}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

// 04 - Tunai / QRIS: minimal satu aktif (tersimpan otomatis ke DB)
function Methods() {
  const { uiConfig, saveUiConfig } = useAdmin()
  const toast = useToast()
  const tc = uiConfig?.trans_config || {}
  const cash = tc.methodCash ?? true
  const qris = tc.methodQris ?? true
  const update = (key, other) => async (v) => {
    if (!v && !other) return toast('Minimal 1 metode bayar harus aktif')
    try {
      await saveUiConfig({ trans_config: { [key]: v } })
      toast('Pengaturan metode bayar disimpan')
    } catch {
      toast('Gagal menyimpan perubahan')
    }
  }
  return (
    <section className="card px-[25px] pb-[22px] pt-[22px]">
      <Head n="04" title="Pilihan Metode Bayar (Payment Gateway & Cash)" sub="Metode pembayaran yang tersedia di layar kasir & struk." right={<Must />} />
      <div className="mt-[18px] space-y-3.5">
        {[
          { on: cash, set: update('methodCash', qris), icon: Banknote, bg: 'bg-emerald-100 text-emerald-600', t: 'Tunai / Cash', tag: 'DEFAULT POS', tagCls: 'bg-emerald-50 text-emerald-700', d: 'Pencatatan uang tunai fisik kasir lengkap dengan hitung nominal diterima & kembalian otomatis.' },
          { on: qris, set: update('methodQris', cash), icon: QrCode, bg: 'bg-indigo-100 text-indigo-600', t: 'QRIS Dinamis (QRIS Auto-Settlement)', tag: 'TERINTEGRASI', tagCls: 'bg-indigo-50 text-indigo-700', d: 'QRIS statis / dinamis QR merchant terintegrasi langsung pada nota thermal & layar display kasir.' },
        ].map((x) => (
          <div key={x.t} className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-slate-50 px-[15px] py-[14px]">
            <span className={`grid h-[36px] w-[36px] shrink-0 place-items-center rounded-lg ${x.bg}`}>
              <x.icon size={19} />
            </span>
            <div className="min-w-0 flex-1 text-[13px] leading-5 text-slate-800">
              <p className="flex items-center gap-2.5">
                {x.t} <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${x.tagCls}`}>{x.tag}</span>
              </p>
              <p>{x.d}</p>
            </div>
            <Toggle on={x.on} onChange={x.set} tone="green" label={x.t} />
          </div>
        ))}
      </div>
      <div className="mt-[18px] flex items-center justify-end border-t border-slate-100 pt-[16px]">
        <span className="font-mono text-[11px] text-slate-600">Gateway: MIDTRANS / XENDIT READY</span>
      </div>
    </section>
  )
}

// 05 - Daftar promo diskon (persen 1-100), tambah / ubah lewat pop up
function Promos() {
  const toast = useToast()
  const [list, setList] = useState([
    { id: 1, name: 'Promo Member (10%)', d: 'Berlaku untuk pelanggan terdaftar member prioritas', v: '10' },
    { id: 2, name: "Jum'at Berkah (15%)", d: "Diskon khusus pemesanan hari Jum'at", v: '15' },
    { id: 3, name: 'Pelajar & Mahasiswa (5%)', d: 'Klaim wajib tunjukkan Kartu Tanda Pelajar / Mahasiswa', v: '5' },
    { id: 4, name: 'Diskon Pelanggan Baru (20%)', d: 'Hanya untuk nota transaksi pertama nomor HP pelanggan', v: '20' },
  ])
  // form pop up: id null = tambah baru, id berisi = edit
  const [form, setForm] = useState(null)
  const close = () => setForm(null)

  const save = () => {
    const name = form.name.trim()
    const v = Number(form.v)
    if (!name) return toast('Nama promo wajib diisi')
    if (!v || v < 1 || v > 100) return toast('Besar diskon harus 1 - 100%')
    if (form.id) {
      setList(list.map((x) => (x.id === form.id ? { ...x, name, v: String(v) } : x)))
      toast('Promo diperbarui')
    } else {
      setList([...list, { id: Date.now(), name, d: 'Promo diskon transaksi', v: String(v) }])
      toast('Promo ditambahkan')
    }
    close()
  }

  return (
    <section className="card px-[25px] pb-[22px] pt-[22px]">
      <SecHead n="05" title="Katalog Diskon & Promo Transaksi" sub="Potongan harga yang dapat dipilih kasir dalam bentuk persentase (1% - 100%).">
        <button type="button" onClick={() => setForm({ id: null, name: '', v: '' })} className="inline-flex items-center gap-2 text-[13px] text-slate-800 hover:text-indigo-700">
          <Plus size={16} /> Tambah Promo Diskon
        </button>
      </SecHead>
      <div className="mt-[18px] space-y-3">
        {list.map((p) => (
          <div key={p.id} className="flex min-h-[72px] items-center gap-4 rounded-xl border border-slate-200 bg-white px-[18px] py-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-[14px] font-bold text-slate-500">%</span>
            <div className="min-w-0 flex-1 text-left">
              <p className="text-[13px] font-semibold leading-5 text-slate-800">{p.name}</p>
              <p className="mt-0.5 text-[11px] leading-4 text-slate-500">{p.d}</p>
            </div>
            <span className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-[12px] font-bold text-slate-800">{p.v}%</span>
            <span className="rounded-md bg-emerald-100 px-3 py-1.5 text-[11px] font-semibold text-emerald-700">Aktif</span>
            <button type="button" aria-label={`Ubah ${p.name}`} onClick={() => setForm({ id: p.id, name: p.name, v: p.v })} className="text-slate-500 hover:text-indigo-600">
              <Pencil size={15} />
            </button>
            <button type="button" aria-label={`Hapus ${p.name}`} onClick={() => setList(list.filter((x) => x.id !== p.id))} className="text-slate-500 hover:text-red-500">
              <Trash2 size={15} />
            </button>
          </div>
        ))}
      </div>

      <Modal open={Boolean(form)} onClose={close} labelledBy="promo-title">
        {form && (
          <>
            <h3 id="promo-title" className="text-[18px] font-bold text-slate-900">{form.id ? 'Ubah Promo Diskon' : 'Tambah Promo Diskon'}</h3>
            <p className="mt-1 text-[12px] text-slate-500">Atur nama promo dan besar potongan harga (1% - 100%).</p>
            <div className="mt-5 space-y-4">
              <MField label="Nama Promo">
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Contoh: Promo Member (10%)" className={mInput} autoFocus />
              </MField>
              <MField label="Besar Diskon (%)">
                <input value={form.v} onChange={(e) => setForm({ ...form, v: digits(e.target.value).slice(0, 3) })} inputMode="numeric" placeholder="10" className={mInput} />
              </MField>
            </div>
            <ModalActions onCancel={close}>
              <button type="button" onClick={save} className={modalPrimary}>
                {form.id ? 'Simpan Perubahan' : 'Tambah Promo'}
              </button>
            </ModalActions>
          </>
        )}
      </Modal>
    </section>
  )
}

export default function TransTab() {
  return (
    <div className="space-y-[26px]">
      <Pickup />
      <Shipping />
      <PayType />
      <Methods />
      <Promos />
    </div>
  )
}