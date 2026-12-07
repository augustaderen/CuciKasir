import { useState, useRef, useEffect } from 'react'
import { Trash2, Printer, RotateCcw, Check } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { calc, rp, validPhone, normPhone, onlyDigits, isDecimalInput } from '../utils/money'
import Receipt from '../components/Receipt'
import Modal from '../components/Modal'
import LocationPicker from '../components/LocationPicker'
import DiscountSelect from '../components/DiscountSelect'
import SpeedSelect from '../components/SpeedSelect'
import StickyFooter from '../components/StickyFooter'
import { waLink } from '../utils/whatsapp'
import { svc, DEMO } from '../services'
import { GUEST_OUTLET } from '../mocks/data'

const OUTLET_COORDS = { lat: -7.5592, lng: 110.8561 }
function haversineKm(a, b) {
  if (!a || !b) return null
  const R = 6371, rad = d => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

const init = { name:'', phone:'', delivery:'outlet', address:'', speedId:'', perfume:'', note:'', cart:[], payLater:false, method:'tunai', received:'', discountId:'none', notify:true, qrisAmount:null, loc:null, mapFailed:false }
export default function Pos() {
  const { session, catalog:C, createOrder, openLogin } = useApp()
  const outlet = session?.outlet || GUEST_OUTLET               // tanpa login = pratinjau
  const cashierName = session?.cashier?.name || 'Pratinjau'
  const [f, setF] = useState(init), [tab, setTab] = useState('kiloan'), [weight, setWeight] = useState('')
  const [errs, setErrs] = useState({}), [satuan, setSatuan] = useState(null), [saved, setSaved] = useState(null), [busy, setBusy] = useState(false), [confirmReset, setConfirmReset] = useState(false)
  const set = (k, v) => setF(p => ({ ...p, [k]: v }))
  // ==========================================
  // GPS & ALAMAT PENGANTARAN OTOMATIS
  // ==========================================
  const addressRequest = useRef(0)

  const [loadingAddress, setLoadingAddress] = useState(false)
  const [addressError, setAddressError] = useState('')
  const [customerFound, setCustomerFound] = useState(false)

  // Auto-fill data pelanggan via nomor WhatsApp (RF-04.1)
  useEffect(() => {
    const digits = onlyDigits(f.phone)
    if (!session || digits.length < 9) {
      setCustomerFound(false)
      return
    }
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const hit = await svc.lookupCustomer(digits)
        if (cancelled) return
        if (hit?.customer_name) {
          setCustomerFound(true)
          setF(p => ({
            ...p,
            name: p.name.trim() ? p.name : hit.customer_name,
            address: p.address.trim() ? p.address : (hit.customer_address || ''),
            loc: p.loc || (hit.latitude != null && hit.longitude != null ? { lat: Number(hit.latitude), lng: Number(hit.longitude) } : null),
          }))
        } else {
          setCustomerFound(false)
        }
      } catch {
        if (!cancelled) setCustomerFound(false)
      }
    }, 450)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [f.phone, session])

  const handleLocationChange = async (loc) => {
    const requestId = ++addressRequest.current

    // Simpan koordinat dari pin peta
    set('loc', loc)

    setErrs((prev) => ({
      ...prev,
      loc: null,
      address: null
    }))

    setAddressError('')

    // Validasi titik koordinat
    if (
      !loc ||
      !Number.isFinite(Number(loc.lat)) ||
      !Number.isFinite(Number(loc.lng))
    ) {
      return
    }

    setLoadingAddress(true)

    const controller = new AbortController()

    // Batasi permintaan agar tidak terus loading
    const timeout = setTimeout(() => {
      controller.abort()
    }, 10000)

    try {
      // Reverse geocoding OpenStreetMap
      const url = new URL(
        'https://nominatim.openstreetmap.org/reverse'
      )

      url.searchParams.set('format', 'jsonv2')
      url.searchParams.set('lat', String(loc.lat))
      url.searchParams.set('lon', String(loc.lng))
      url.searchParams.set('zoom', '18')
      url.searchParams.set('addressdetails', '1')
      url.searchParams.set('accept-language', 'id')

      const response = await fetch(url.toString(), {
        signal: controller.signal,
        headers: {
          Accept: 'application/json'
        }
      })

      if (!response.ok) {
        throw new Error(
          'Layanan pencarian alamat tidak tersedia.'
        )
      }

      const data = await response.json()

      // Abaikan hasil permintaan yang sudah tidak aktif
      if (requestId !== addressRequest.current) {
        return
      }

      if (!data.display_name) {
        throw new Error(
          'Alamat tidak ditemukan untuk titik ini.'
        )
      }

      // Masukkan alamat otomatis ke textarea
      setF((prev) => {
        if (
          prev.delivery !== 'kurir' ||
          prev.loc?.lat !== loc.lat ||
          prev.loc?.lng !== loc.lng
        ) {
          return prev
        }

        return {
          ...prev,
          address: data.display_name
        }
      })

    } catch (error) {
      if (requestId !== addressRequest.current) {
        return
      }

      console.error(
        'Gagal mengambil alamat otomatis:',
        error
      )

      setAddressError(
        'Alamat belum berhasil ditemukan. ' +
        'Coba klik titik lain atau isi alamat secara manual.'
      )

    } finally {
      clearTimeout(timeout)

      if (requestId === addressRequest.current) {
        setLoadingAddress(false)
      }
    }
  }

  const speed = C.speeds.find(s => s.id === f.speedId) || null
  const discount = C.discounts.find(d => d.id === f.discountId) || C.discounts[0]
  const t = calc({ items:f.cart, speed, delivery:f.delivery, discount, deliveryFee:C.deliveryFee })
  const received = Number(f.received) || 0
  const change = f.method==='tunai' && !f.payLater ? Math.max(0, received - t.total) : 0
  const kurang = f.method==='tunai' && !f.payLater && t.total > 0 ? Math.max(0, t.total - received) : 0   // selisih bila uang diterima < tagihan
  const kurangText = `Uang kurang : - Rp. ${kurang.toLocaleString('id-ID')}`
  // QRIS: kasir mengonfirmasi dana sudah masuk. Konfirmasi hanya berlaku untuk total yang sama.
  const qrisOk = t.total > 0 && f.qrisAmount === t.total
  const payment = f.payLater ? { status:'belum', method:'nanti', paid:0, change:0 }
    : f.method==='qris' ? { status: qrisOk?'lunas':'belum', method:'qris', paid: qrisOk?t.total:0, change:0 }
    : { status: received>=t.total ? 'lunas':'belum', method:'tunai', paid:received, change }
  const draft = { outlet, cashier:cashierName, createdAt:new Date().toISOString(), customer:{ name:f.name, phone:normPhone(f.phone) },
    delivery:f.delivery, address:f.address, location: f.delivery==='kurir' ? f.loc : null, speed, perfume:f.perfume, note:f.note, items:f.cart, discountId:discount.id, totals:t, payment, status:'masuk',
    eta: speed ? new Date(Date.now()+speed.hours*36e5).toISOString() : null }

  const addKiloan = s => {
    const w = Number(String(weight).replace(',','.'))
    if (!(w > 0)) return setErrs(e => ({ ...e, weight:'Berat harus lebih besar dari nol' }))
    setErrs(e => ({ ...e, weight:null, cart:null }))
    setF(p => ({ ...p, cart:[...p.cart.filter(i => i.type !== 'Kiloan'), { key:s.id, name:s.name, qty:w, price:s.price, unit:'kg', type:'Kiloan' }], qrisAmount: null }))
  }
  const addSatuan = qtys => {
    const add = []
    C.satuan.find(c => c.cat === satuan).items.forEach(it => { const q = Number(qtys[it.id]); if (q > 0) add.push({ key:it.id, name:it.name, qty:q, price:it.price, unit:C.satuan.find(c=>c.cat===satuan).unit, type:'Satuan' }) })
    if (!add.length) return false
    setF(p => ({ ...p, cart:[...p.cart.filter(i => !add.some(a => a.key === i.key)), ...add] })); setErrs(e => ({ ...e, cart:null })); setSatuan(null); return true
  }
  const maxRadiusKm = Number(C?.maxDeliveryRadiusKm || 5)
  const distanceKm = f.delivery === 'kurir' && f.loc ? haversineKm(OUTLET_COORDS, f.loc) : null
  const overRadius = distanceKm != null && distanceKm > maxRadiusKm

  const validate = () => {
    const e = {}
    if (!f.name.trim()) e.name = 'Nama pelanggan wajib diisi'
    if (!validPhone(f.phone)) e.phone = 'Nomor WhatsApp tidak valid (contoh 8123456789)'
    if (f.delivery==='kurir' && !f.address.trim()) e.address = 'Alamat wajib untuk antar kurir'
    if (f.delivery==='kurir' && !f.loc && !f.mapFailed) e.loc = 'Pilih titik lokasi pengantaran pada peta'
    if (f.delivery==='kurir' && overRadius) e.loc = `Jarak pengantaran (${distanceKm.toFixed(1)} km) melebihi batas maksimal ${maxRadiusKm} km dari pengaturan Admin`
    if (!speed) e.speed = 'Pilih kecepatan layanan'
    if (!f.perfume) e.perfume = 'Pilih parfum'
    if (!f.cart.length) e.cart = 'Pilih minimal satu layanan'
    else if (f.cart.some(i => !(i.qty > 0))) e.cart = 'Berat/jumlah harus lebih besar dari nol'
    if (!f.payLater && f.method==='tunai' && received < t.total) e.pay = 'Uang diterima kurang dari total tagihan'
    if (!f.payLater && f.method==='qris' && !qrisOk) e.pay = 'Konfirmasi dulu bahwa pembayaran QRIS sudah diterima'
    setErrs(e); return !Object.keys(e).length
  }
  const submit = async () => {
    if (busy) return
    if (!session) return openLogin()               // pratinjau: simpan transaksi butuh login
    if (!validate()) return
    setBusy(true)
    try {
      const { outlet: _o, cashier: _c, createdAt: _t, ...rest } = draft
      const o = await createOrder(rest)
      if (f.notify && !DEMO) svc.notify(o).catch(() => {}) // API MODE: lewat backend
      setSaved(o)
    } catch (x) { setErrs({ pay:'Gagal menyimpan: ' + x.message }) } finally { setBusy(false) }
  }
  const reset = () => { setF(init); setWeight(''); setErrs({}); setSaved(null) }

  return <div className="grid lg:grid-cols-[1fr_360px] gap-4 items-start">
    <div className="space-y-4">
      <h1 className="font-bold text-lg">Input Nota & Transaksi Laundry</h1>
      <section className="card"><h2 className="font-bold text-indigo-700 mb-3">1. Data Pelanggan & Pengiriman</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <div><label className="lbl">Nama Pelanggan *</label><input className="inp" value={f.name} onChange={e=>set('name',e.target.value)} placeholder="Masukkan nama pelanggan..."/>{errs.name&&<div className="err">{errs.name}</div>}</div>
          <div><label className="lbl">Nomor WhatsApp *</label><div className="flex gap-1"><span className="inp w-16 text-center">+62</span><input className="inp" type="tel" inputMode="numeric" maxLength={14} autoComplete="tel-national" value={f.phone} onChange={e=>set('phone',onlyDigits(e.target.value).slice(0,14))} placeholder="8xxxxxxxxxx"/></div>{customerFound&&<p className="text-xs text-emerald-600 mt-1">✓ Pelanggan terdaftar ditemukan — data otomatis terisi</p>}{errs.phone&&<div className="err">{errs.phone}</div>}</div>
          <div><label className="lbl">Pengambilan</label><div className="flex bg-slate-50 rounded-lg p-1">{[['outlet','Ambil di Outlet'],['kurir','Antar Kurir']].map(([v,l])=><button key={v} onClick={()=>set('delivery',v)} className={`flex-1 rounded-md py-1.5 text-sm ${f.delivery===v?'bg-white shadow font-semibold':'text-slate-500'}`}>{l}</button>)}</div></div>
          <div><label className="lbl">Kecepatan Layanan *</label><SpeedSelect value={f.speedId} onChange={v=>set('speedId',v)} speeds={C.speeds}/>{errs.speed&&<div className="err">{errs.speed}</div>}</div>

          {f.delivery === 'kurir' && (
            <div className="sm:col-span-2 space-y-3">
              {/* Urutan: titik GPS (peta) dulu â†’ alamat terisi otomatis dari titik tersebut */}
              <div>
                <label className="lbl">PINPOINT LOKASI GPS PETA <span className="font-normal text-slate-500">(geser pin atau klik pada peta)</span></label>
                <LocationPicker
                  value={f.loc}
                  onChange={handleLocationChange}
                  onFail={(v) => set('mapFailed', v)}
                />

{loadingAddress && (
  <p className="text-xs text-indigo-600 mt-1">
    Mengambil alamat dari titik peta...
  </p>
)}

{addressError && (
  <p className="text-xs text-red-600 mt-1">
    {addressError}
  </p>
)}

                {distanceKm != null && (
                  <p className={`text-xs mt-1 font-medium ${overRadius ? 'text-red-600' : 'text-emerald-700'}`}>
                    Jarak dari outlet: {distanceKm.toFixed(1)} km (Maks. {maxRadiusKm} km dari pengaturan Admin)
                  </p>
                )}

                {errs.loc && <div className="err">{errs.loc}</div>}
              </div>
                            <div>
                <label className="lbl">Alamat Pengantaran *</label>
                <textarea
                  className="inp"
                  rows={3}
                  value={f.address}
                  onChange={(e) => {
                    addressRequest.current += 1
                    setLoadingAddress(false)
                    set('address', e.target.value)
                  }}
                  placeholder="Alamat otomatis terisi setelah memilih titik peta. Tambahkan nomor rumah, RT/RW, dan patokan..."
                />
                {errs.address && <div className="err">{errs.address}</div>}
              </div>

            </div>
          )}

          <div><label className="lbl">Pilihan Parfum *</label><select className="inp" value={f.perfume} onChange={e=>set('perfume',e.target.value)}><option value="">Pilih Aroma Parfum...</option>{C.perfumes.map(p=><option key={p}>{p}</option>)}</select>{errs.perfume&&<div className="err">{errs.perfume}</div>}</div>
          <div><label className="lbl">Catatan Khusus Pakaian</label><textarea className="inp" rows={1} value={f.note} onChange={e=>set('note',e.target.value)} placeholder="Tambahkan catatan khusus pakaian jika ada..."/></div>
        </div></section>

      <section className="card"><h2 className="font-bold text-indigo-700 mb-3">2. Input Layanan</h2>
        <div className="flex gap-1 bg-slate-50 rounded-lg p-1 mb-3">{[['kiloan','Kiloan'],['satuan','Satuan']].map(([v,l])=><button key={v} onClick={()=>setTab(v)} className={`flex-1 rounded-md py-2 text-sm font-semibold ${tab===v?'bg-indigo-600 text-white':'text-slate-500'}`}>{l}</button>)}</div>
        {tab==='kiloan' ? <>
          <label className="lbl">INPUT BOBOT CUCIAN (KILOAN)</label>
          <div className="flex items-center gap-2 mb-3"><input className="inp text-xl font-bold max-w-48" inputMode="decimal" value={weight} onChange={e=>{ if (isDecimalInput(e.target.value)) setWeight(e.target.value) }} placeholder="0,00"/><span className="text-xs text-slate-500">KG</span></div>{errs.weight&&<div className="err mb-2">{errs.weight}</div>}
          <div className="grid sm:grid-cols-3 gap-3">{C.kiloan.map(s=>{const on=f.cart.some(i=>i.key===s.id); return <button type="button" key={s.id} onClick={()=>addKiloan(s)} className={`group text-left rounded-xl border-2 p-3 transition-colors ${on?'border-indigo-500 bg-indigo-50':'border-slate-100 hover:border-indigo-300'}`}>
            <div className="flex items-start justify-between gap-2"><b className="text-sm">{s.name}</b><span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-indigo-600">{s.unit}</span></div>
            <div className="text-xs text-slate-500">{s.desc}</div>
            <div className="mt-2 text-sm font-bold">{rp(s.price)} <span className="text-xs font-normal">/{s.unit}</span></div>
            <div className={`mt-2 text-center transition-colors ${on?'btn':'btn2 group-hover:!bg-indigo-200 group-hover:!border-indigo-200 group-hover:!text-indigo-800'}`}>{on?'âœ“ Terpilih':'Pilih Layanan'}</div></button>})}</div></>
        : <div className="grid sm:grid-cols-3 gap-3">{C.satuan.map(c=><button key={c.cat} onClick={()=>setSatuan(c.cat)} className="group text-left rounded-xl border-2 border-slate-100 hover:border-indigo-300 p-3">
            <div className="flex items-start justify-between gap-2"><b className="text-sm">{c.cat}</b><span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-indigo-600">{c.unit}</span></div>
            <div className="text-xs text-slate-500">{c.items.map(i=>i.name).join(', ')}</div>
            <div className="mt-2 text-sm font-bold">{rp(Math.min(...c.items.map(i=>i.price)))} - {rp(Math.max(...c.items.map(i=>i.price)))} /{c.unit}</div>
            {/* saat kursor melayang di kartu, tombol berubah ungu muda */}
            <div className="btn2 mt-2 text-center transition-colors group-hover:!bg-indigo-200 group-hover:!border-indigo-200 group-hover:!text-indigo-800">Pilih Layanan</div></button>)}</div>}
        <h3 className="font-bold mt-5 mb-2">Keranjang Belanja</h3>
        {f.cart.length ? f.cart.map(i=><div key={i.key} className="flex items-center justify-between border rounded-lg p-2 mb-2 text-sm"><div><b>{i.name}</b> <span className="text-[10px] bg-indigo-100 text-indigo-700 rounded px-1">{i.type}</span><div className="text-xs text-slate-500">{i.qty} {i.unit} Ã— {rp(i.price)}</div></div>
          <div className="flex items-center gap-3"><b>{rp(Math.round(i.price*i.qty))}</b><button aria-label="Hapus" onClick={()=>setF(p=>({...p,cart:p.cart.filter(x=>x.key!==i.key)}))}><Trash2 size={15} className="text-red-500"/></button></div></div>)
          : <div className="text-center text-sm text-slate-400 py-6 border border-dashed rounded-lg">Keranjang Belanja Kosong<br/>Pilih layanan di atas untuk menambah transaksi</div>}
        {errs.cart&&<div className="err">{errs.cart}</div>}
        <div className="flex justify-between bg-indigo-50 rounded-lg p-3 mt-2 font-bold text-sm"><span>TOTAL TAGIHAN</span><span className="text-indigo-700">{rp(t.total)}</span></div></section>

      <section className="card"><h2 className="font-bold text-indigo-700 mb-3">3. Pembayaran</h2>
        <label className="lbl">Tipe Transaksi Pembayaran</label>
        <div className="flex bg-slate-50 rounded-lg p-1 mb-3">{[[false,'Bayar Sekarang (Lunas)'],[true,'Bayar Nanti (Saat Ambil / COD)']].map(([v,l])=><button key={l} onClick={() => setF(p => ({...p, payLater:v, qrisAmount:null}))} className={`flex-1 rounded-md py-2 text-sm font-semibold ${f.payLater===v?'bg-green-600 text-white':'text-slate-500'}`}>{l}</button>)}</div>
        {!f.payLater && <div className="grid sm:grid-cols-2 gap-3 mb-3">
          <div><label className="lbl">Pilih Metode Bayar</label><div className="flex bg-slate-50 rounded-lg p-1">{[['tunai','Tunai / Cash'],['qris','QRIS']].map(([v,l])=><button key={v} onClick={()=>setF(p=>({...p,method:v,qrisAmount:null}))} className={`flex-1 rounded-md py-1.5 text-sm ${f.method===v?'bg-white shadow font-semibold':'text-slate-500'}`}>{l}</button>)}</div></div>
          {f.method === 'tunai' ? (
            <div><label className="lbl">Nominal Uang Diterima (Rp)</label>
              <input className="inp w-full" inputMode="numeric" value={f.received} onChange={(e) => set('received', e.target.value.replace(/\D/g, ''))} placeholder="0"/>
              {kurang > 0 && <div role="alert" className="mt-1 text-xs font-bold text-red-600">{kurangText}</div>}</div>
          ) : (
            <div><label className="lbl">Konfirmasi Pembayaran QRIS</label>
              <label className="flex items-center gap-2 text-sm rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <input type="checkbox" checked={qrisOk} disabled={t.total <= 0} onChange={e => set('qrisAmount', e.target.checked ? t.total : null)}/>
                Dana {rp(t.total)} sudah diterima</label></div>
          )}
        </div>}
        <label className="lbl">Pilihan Diskon / Promo</label>
        <DiscountSelect value={f.discountId} onChange={v=>set('discountId',v)} discounts={C.discounts} subtotal={t.subtotal}/>
        {f.cart.length > 0 && !t.discOk && <div className="err">Syarat promo belum terpenuhi, diskon tidak diterapkan.</div>}
        {errs.pay&&<div className="err">{errs.pay}</div>}
        <div className="flex flex-wrap justify-between gap-2 bg-slate-50 rounded-lg p-3 mt-3 text-sm font-bold"><span>TAGIHAN: <span className="text-indigo-700">{rp(t.total)}</span></span>{kurang > 0 ? <span className="bg-red-100 text-red-700 rounded px-2">{kurangText}</span> : <span className="bg-green-100 text-green-700 rounded px-2">KEMBALIAN KASIR: {rp(change)}</span>}</div>
        <div className="flex items-center justify-between mt-3"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.notify} onChange={e=>set('notify',e.target.checked)}/>Kirim Notifikasi WhatsApp</label>
          <button className="btn" disabled={busy} onClick={submit}>{session ? 'Selesai & Cetak Nota' : 'Masuk untuk Menyimpan'}</button></div></section>
    </div>

    <aside className="space-y-3 lg:sticky lg:top-20 lg:max-h-[calc(100vh-9.5rem)] lg:overflow-y-auto">
      <div className="flex items-center gap-2 text-sm font-bold text-slate-800"><span>Pratinjau Struk</span></div>
      <Receipt order={draft} printable={!saved}/>
      <button className="btn2 w-full flex items-center justify-center gap-2" disabled={!f.cart.length} onClick={()=>window.print()}><Printer size={14}/>Cetak Ulang Nota</button>
    </aside>

    {/* Footer POS â€” menempel di bawah layar; kiri: kasir, kanan: Reset Form */}
    <StickyFooter>
      <span>Kasir: <b>{session?.cashier?.name || 'Belum Login'}</b></span>
      <button className="btn2 text-red-600 flex items-center justify-center gap-2 !py-1.5" onClick={()=>setConfirmReset(true)}><RotateCcw size={14}/>Reset Form</button>
    </StickyFooter>

    {satuan && <SatuanModal cat={C.satuan.find(c=>c.cat===satuan)} onClose={()=>setSatuan(null)} onAdd={addSatuan}/>}
    {confirmReset && <Modal title="Reset Form?" onClose={()=>setConfirmReset(false)}><p className="text-sm text-slate-500">Data transaksi yang belum disimpan akan dihapus.</p><div className="flex justify-end gap-2 mt-4"><button className="btn2" onClick={()=>setConfirmReset(false)}>Batal</button><button className="btn bg-red-600 hover:bg-red-700" onClick={()=>{setConfirmReset(false);reset()}}>Ya, Reset Form</button></div></Modal>}
    {saved && <Modal title="Transaksi Tersimpan" wide>
      <div className="flex items-center gap-2 text-green-700 text-sm mb-3"><Check size={16}/>Nota {saved.invoice} masuk ke Riwayat dan Antrean.</div>
      <Receipt order={saved} printable/>
      {f.notify && <div className="mt-3 text-xs bg-green-50 border border-green-200 rounded-lg p-2"><a className="btn inline-block" href={waLink(saved)} target="_blank" rel="noreferrer">Buka WhatsApp</a> Pesan BELUM terkirim sampai Anda menekan Kirim di WhatsApp.</div>}
      <div className="flex gap-2 mt-3"><button className="btn2 flex-1" onClick={()=>window.print()}>Cetak Nota</button><button className="btn flex-1" onClick={reset}>Kembali ke Transaksi</button></div></Modal>}
  </div>
}

function SatuanModal({ cat, onClose, onAdd }) {
  const [q, setQ] = useState({}), [err, setErr] = useState('')
  return <Modal title={`Pilihan Layanan â€” ${cat.cat}`} onClose={onClose}>
    {cat.items.map(i=><div key={i.id} className="flex items-center justify-between py-2 border-b text-sm"><div><b>{i.name}</b><div className="text-xs text-slate-500">{rp(i.price)} /{cat.unit}</div></div>
      <input type="number" min="0" step={cat.unit==='mÂ²'?'0.1':'1'} className="inp w-24" value={q[i.id]||''} placeholder="0" onChange={e=>setQ({...q,[i.id]:e.target.value})}/></div>)}
    {err&&<div className="err">{err}</div>}
    <div className="flex justify-end gap-2 mt-4"><button className="btn2" onClick={onClose}>Batal</button><button className="btn" onClick={()=>{ if(!onAdd(q)) setErr('Isi jumlah lebih besar dari nol') }}>+ Tambahkan ke Keranjang</button></div>
  </Modal>
}

