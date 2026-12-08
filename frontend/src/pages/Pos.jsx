import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Check, Printer, RotateCcw, Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { calc, isDecimalInput, normPhone, onlyDigits, rp, validPhone } from '../utils/money'
import { waLink } from '../utils/whatsapp'
import { DEMO, svc } from '../services'
import { GUEST_OUTLET } from '../mocks/data'
import Receipt from '../components/Receipt'
import Modal from '../components/Modal'
import LocationPicker from '../components/LocationPicker'
import DiscountSelect from '../components/DiscountSelect'
import SpeedSelect from '../components/SpeedSelect'
import StickyFooter from '../components/StickyFooter'

const OUTLET_COORDS = { lat: -7.5592, lng: 110.8561 }
function haversineKm(a, b) {
  if (!a || !b) return null
  const R = 6371, rad = d => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

const initialForm = {
  name: '', phone: '', delivery: 'outlet', address: '', loc: null,
  speedId: '', perfume: '', note: '', cart: [], discountId: 'none',
  payLater: false, method: 'tunai', received: '', qrisAmount: null,
  notify: true, mapFailed: false
}
export default function Pos() {
  const { session, catalog, orders, createOrder, editOrder, openLogin } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const editId = searchParams.get('edit')
  const editing = editId ? orders.find(order => String(order.id) === editId) : null

  const outlet = catalog?.outlet || session?.outlet || GUEST_OUTLET
  const tc = catalog?.transConfig || {}
  const allowOutlet = tc.pickupOutlet !== false
  const allowCourier = tc.pickupCourier !== false
  const allowPayNow = tc.payNow !== false
  const allowPayLater = tc.payLater !== false
  const allowCash = tc.methodCash !== false
  const allowQris = tc.methodQris !== false
  const cashierName = session?.cashier?.name || 'Pratinjau'

  const [form, setForm] = useState(initialForm)

  useEffect(() => {
    setForm(prev => {
      let next = prev
      if (prev.delivery === 'outlet' && !allowOutlet && allowCourier) next = { ...next, delivery: 'kurir' }
      if (prev.delivery === 'kurir' && !allowCourier && allowOutlet) next = { ...next, delivery: 'outlet' }
      if (!prev.payLater && !allowPayNow && allowPayLater) next = { ...next, payLater: true }
      if (prev.payLater && !allowPayLater && allowPayNow) next = { ...next, payLater: false }
      if (prev.method === 'tunai' && !allowCash && allowQris) next = { ...next, method: 'qris' }
      if (prev.method === 'qris' && !allowQris && allowCash) next = { ...next, method: 'tunai' }
      return next
    })
  }, [allowOutlet, allowCourier, allowPayNow, allowPayLater, allowCash, allowQris])
  const [tab, setTab] = useState('kiloan')
  const [weight, setWeight] = useState('')
  const [errors, setErrors] = useState({})
  const [satuan, setSatuan] = useState(null)
  const [saved, setSaved] = useState(null)
  const [busy, setBusy] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [customerFound, setCustomerFound] = useState(false)
  const [loadingAddress, setLoadingAddress] = useState(false)
  const [addressError, setAddressError] = useState('')
  const addressRequest = useRef(0)

  const set = (key, value) => setForm(prev => ({ ...prev, [key]: value }))

  // Isi ulang form menggunakan transaksi yang dipilih dari Antrean Masuk.
  useEffect(() => {
    if (!editing) return

    const items = Array.isArray(editing.items) ? editing.items : []
    const kiloan = items.find(item => item.type === 'Kiloan')

    setForm({
      ...initialForm,
      name: editing.customer?.name || '',
      phone: normPhone(editing.customer?.phone || ''),
      delivery: editing.delivery || 'outlet',
      address: editing.address || '',
      loc: editing.location || null,
      speedId: editing.speed?.id || '',
      perfume: editing.perfume || '',
      note: editing.note || '',
      cart: items.map(item => ({ ...item })),
      discountId: editing.discountId || 'none',
      payLater: editing.payment?.status !== 'lunas',
      method: editing.payment?.method === 'qris' ? 'qris' : 'tunai',
      received: String(editing.payment?.paid || ''),
      notify: false
    })
    setWeight(kiloan ? String(kiloan.qty) : '')
    setErrors({})
    setSaved(null)
    setCustomerFound(false)
    addressRequest.current += 1
    setLoadingAddress(false)
    setAddressError('')
  }, [editing?.id])

  // Autofill pelanggan hanya untuk transaksi baru, jangan timpa data saat edit.
  useEffect(() => {
    const digits = onlyDigits(form.phone)
    if (!session || editId || digits.length < 9) {
      setCustomerFound(false)
      return
    }

    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const result = await svc.lookupCustomer(digits)
        if (cancelled) return

        setCustomerFound(Boolean(result?.customer_name))
        if (!result?.customer_name) return

        setForm(prev => ({
          ...prev,
          name: prev.name.trim() || result.customer_name,
          address: prev.address.trim() || result.customer_address || '',
          loc: prev.loc || (
            result.latitude != null && result.longitude != null
              ? { lat: Number(result.latitude), lng: Number(result.longitude) }
              : null
          )
        }))
      } catch {
        if (!cancelled) setCustomerFound(false)
      }
    }, 450)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [form.phone, session, editId])

  // Klik peta / geser pin -> alamat otomatis, tetap bisa diedit manual.
  const handleLocationChange = async location => {
    const requestId = ++addressRequest.current
    set('loc', location)
    setErrors(prev => ({ ...prev, loc: null, address: null }))
    setAddressError('')

    if (!location || !Number.isFinite(Number(location.lat)) ||
        !Number.isFinite(Number(location.lng))) return

    setLoadingAddress(true)
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)

    try {
      const url = new URL('https://nominatim.openstreetmap.org/reverse')
      url.searchParams.set('format', 'jsonv2')
      url.searchParams.set('lat', String(location.lat))
      url.searchParams.set('lon', String(location.lng))
      url.searchParams.set('zoom', '18')
      url.searchParams.set('addressdetails', '1')
      url.searchParams.set('accept-language', 'id')

      const response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' }
      })
      if (!response.ok) throw new Error('Layanan pencarian alamat tidak tersedia.')

      const data = await response.json()
      if (requestId !== addressRequest.current) return
      if (!data.display_name) throw new Error('Alamat tidak ditemukan.')

      setForm(prev => {
        if (prev.delivery !== 'kurir' ||
            prev.loc?.lat !== location.lat ||
            prev.loc?.lng !== location.lng) return prev
        return { ...prev, address: data.display_name }
      })
    } catch (error) {
      if (requestId === addressRequest.current) {
        setAddressError('Alamat gagal ditemukan. Pilih titik lain atau isi secara manual.')
        console.error('Gagal mengambil alamat GPS:', error)
      }
    } finally {
      clearTimeout(timeout)
      if (requestId === addressRequest.current) setLoadingAddress(false)
    }
  }

  const speed = catalog.speeds.find(item => item.id === form.speedId) || null
  const discount = catalog.discounts.find(item => item.id === form.discountId) || catalog.discounts[0]
  const totals = calc({
    items: form.cart,
    speed,
    delivery: form.delivery,
    discount,
    deliveryFee: catalog.deliveryFee
  })
  const received = Number(form.received) || 0
  const change = form.method === 'tunai' && !form.payLater
    ? Math.max(0, received - totals.total) : 0
  const shortfall = !editing && form.method === 'tunai' && !form.payLater
    ? Math.max(0, totals.total - received) : 0
  const shortfallText = `Uang kurang : - Rp. ${shortfall.toLocaleString('id-ID')}`
  const qrisConfirmed = totals.total > 0 && form.qrisAmount === totals.total

  const payment = form.payLater
    ? { status: 'belum', method: 'nanti', paid: 0, change: 0 }
    : form.method === 'qris'
      ? { status: qrisConfirmed ? 'lunas' : 'belum', method: 'qris', paid: qrisConfirmed ? totals.total : 0, change: 0 }
      : { status: received >= totals.total ? 'lunas' : 'belum', method: 'tunai', paid: received, change }

  const draft = {
    ...(editing || {}),
    outlet,
    cashier: cashierName,
    createdAt: editing?.createdAt || new Date().toISOString(),
    customer: { name: form.name, phone: normPhone(form.phone) },
    delivery: form.delivery,
    address: form.address,
    location: form.delivery === 'kurir' ? form.loc : null,
    speed,
    perfume: form.perfume,
    note: form.note,
    items: form.cart,
    discountId: discount.id,
    totals,
    payment: editing?.payment || payment,
    status: editing?.status || 'masuk',
    eta: editing?.eta || (speed ? new Date(Date.now() + speed.hours * 36e5).toISOString() : null)
  }

  const addKiloan = service => {
    const qty = Number(String(weight).replace(',', '.'))
    if (!(qty > 0)) {
      setErrors(prev => ({ ...prev, weight: 'Berat harus lebih besar dari nol.' }))
      return
    }
    setForm(prev => ({
      ...prev,
      cart: [
        ...prev.cart.filter(item => item.type !== 'Kiloan'),
        { key: service.id, name: service.name, qty, price: service.price, unit: 'kg', type: 'Kiloan' }
      ],
      qrisAmount: null
    }))
    setErrors(prev => ({ ...prev, weight: null, cart: null }))
  }
  const addSatuan = quantities => {
    const category = catalog.satuan.find(item => item.cat === satuan)
    if (!category) return false
    const added = category.items.flatMap(item => {
      const qty = Number(quantities[item.id])
      return qty > 0 ? [{ key: item.id, name: item.name, qty, price: item.price, unit: category.unit, type: 'Satuan' }] : []
    })
    if (!added.length) return false

    setForm(prev => ({
      ...prev,
      cart: [...prev.cart.filter(item => !added.some(next => next.key === item.key)), ...added],
      qrisAmount: null
    }))
    setErrors(prev => ({ ...prev, cart: null }))
    setSatuan(null)
    return true
  }

  const maxRadiusKm = Number(catalog?.maxDeliveryRadiusKm || 5)
  const distanceKm = form.delivery === 'kurir' && form.loc ? haversineKm(OUTLET_COORDS, form.loc) : null
  const overRadius = distanceKm != null && distanceKm > maxRadiusKm

  const validate = () => {
    const next = {}
    if (!form.name.trim()) next.name = 'Nama pelanggan wajib diisi.'
    if (!validPhone(form.phone)) next.phone = 'Nomor WhatsApp tidak valid.'
    if (form.delivery === 'kurir' && !form.address.trim()) next.address = 'Alamat pengantaran wajib diisi.'
    if (form.delivery === 'kurir' && !form.loc && !form.mapFailed) next.loc = 'Pilih titik pengantaran di peta.'
    if (form.delivery === 'kurir' && overRadius) next.loc = `Jarak pengantaran (${distanceKm.toFixed(1)} km) melebihi batas maksimal ${maxRadiusKm} km dari pengaturan Admin.`
    if (!speed) next.speed = 'Pilih kecepatan layanan.'
    if (!form.perfume) next.perfume = 'Pilih parfum.'
    if (!form.cart.length) next.cart = 'Pilih minimal satu layanan.'
    else if (form.cart.some(item => !(Number(item.qty) > 0))) next.cart = 'Berat/jumlah harus lebih besar dari nol.'
    if (!editing && !form.payLater && form.method === 'tunai' && received < totals.total) next.pay = 'Uang diterima kurang dari total tagihan.'
    if (!editing && !form.payLater && form.method === 'qris' && !qrisConfirmed) next.pay = 'Konfirmasi pembayaran QRIS terlebih dahulu.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = async () => {
    if (busy) return
    if (!session) return openLogin()
    if (editId && !editing) {
      setErrors({ pay: 'Pesanan untuk diedit tidak ditemukan. Kembali ke Antrean lalu coba lagi.' })
      return
    }
    if (!validate()) return

    setBusy(true)
    try {
      if (editing) {
        if (editing.status !== 'masuk') throw new Error('Hanya pesanan Antrean Masuk yang dapat diedit.')
        if (typeof editOrder !== 'function') throw new Error('Fungsi editOrder tidak tersedia di AppContext.')
        // Sinkronkan bobot kiloan terbaru jika kasir mengubah input berat tanpa klik ulang kartu layanan
        const parsedW = Number(String(weight).replace(',', '.'))
        const syncedCart = form.cart.map(item =>
          item.type === 'Kiloan' && Number.isFinite(parsedW) && parsedW > 0
            ? { ...item, qty: parsedW }
            : item
        )
        // Jangan mengubah invoice, status, dan pembayaran yang sudah tercatat.
        await editOrder(editing, {
          customer: { name: form.name.trim(), phone: normPhone(form.phone) },
          delivery: form.delivery,
          address: form.delivery === 'kurir' ? form.address : '',
          location: form.delivery === 'kurir' ? form.loc : null,
          speed,
          perfume: form.perfume,
          note: form.note,
          items: syncedCart,
          discountId: discount.id,
          totals
        })

        const base = location.pathname.replace(/\/$/, '')
        navigate(`${base}/antrean`, { replace: true })

        return
      }

      const { outlet: _outlet, cashier: _cashier, createdAt: _date, ...orderData } = draft
      const order = await createOrder(orderData)
      if (form.notify && !DEMO) svc.notify(order).catch(() => {})
      setSaved(order)
    } catch (error) {
      setErrors(prev => ({ ...prev, pay: `Gagal menyimpan: ${error.message}` }))
    } finally {
      setBusy(false)
    }
  }

  const reset = () => {
    addressRequest.current += 1
    setForm({ ...initialForm })
    setWeight('')
    setErrors({})
    setSaved(null)
    setAddressError('')
    setLoadingAddress(false)
    setCustomerFound(false)
    if (editId) navigate({ pathname: location.pathname, search: '' }, { replace: true })
  }

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-4 items-start">
      <div className="space-y-4">
        <h1 className="font-bold text-lg">
          {editing ? `Edit Pesanan — ${editing.invoice}` : 'Input Nota & Transaksi Laundry'}
        </h1>

        <section className="card">
          <h2 className="font-bold text-indigo-700 mb-3">1. Data Pelanggan & Pengiriman</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="lbl">Nama Pelanggan *</label>
              <input className="inp" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Masukkan nama pelanggan..." />
              {errors.name && <div className="err">{errors.name}</div>}
            </div>
            <div>
              <label className="lbl">Nomor WhatsApp *</label>
              <div className="flex gap-1">
                <span className="inp w-16 text-center">+62</span>
                <input className="inp" type="tel" inputMode="numeric" maxLength={14} autoComplete="tel-national"
                  value={form.phone} onChange={e => set('phone', onlyDigits(e.target.value).slice(0, 14))} placeholder="8xxxxxxxxxx" />
              </div>
              {customerFound && <p className="text-xs text-emerald-600 mt-1">✓ Pelanggan terdaftar ditemukan — data otomatis terisi</p>}
              {errors.phone && <div className="err">{errors.phone}</div>}
            </div>
            <div>
              <label className="lbl">Pengambilan</label>
              <div className="flex bg-slate-50 rounded-lg p-1">
                {[['outlet', 'Ambil di Outlet', allowOutlet], ['kurir', 'Antar Kurir', allowCourier]].filter(([, , ok]) => ok).map(([value, label]) => (
                  <button key={value} type="button" onClick={() => set('delivery', value)}
                    className={`flex-1 rounded-md py-1.5 text-sm ${form.delivery === value ? 'bg-white shadow font-semibold' : 'text-slate-500'}`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="lbl">Kecepatan Layanan *</label>
              <SpeedSelect value={form.speedId} onChange={value => set('speedId', value)} speeds={catalog.speeds} />
              {errors.speed && <div className="err">{errors.speed}</div>}
            </div>

            {form.delivery === 'kurir' && (
              <div className="sm:col-span-2 space-y-3">
                <div>
                  <label className="lbl">PINPOINT LOKASI GPS PETA <span className="font-normal text-slate-500">(geser pin atau klik pada peta)</span></label>
                  <LocationPicker value={form.loc} onChange={handleLocationChange} onFail={value => set('mapFailed', value)} />
                  {loadingAddress && <p className="text-xs text-indigo-600 mt-1">Mengambil alamat dari titik peta...</p>}
                  {addressError && <p className="text-xs text-red-600 mt-1">{addressError}</p>}
                  {distanceKm != null && (
                    <p className={`text-xs mt-1 font-medium ${overRadius ? 'text-red-600' : 'text-emerald-700'}`}>
                      Jarak dari outlet: {distanceKm.toFixed(1)} km (Maks. {maxRadiusKm} km dari pengaturan Admin)
                    </p>
                  )}
                  {errors.loc && <div className="err">{errors.loc}</div>}
                </div>
                <div>
                  <label className="lbl">Alamat Pengantaran *</label>
                  <textarea className="inp" rows={3} value={form.address}
                    onChange={e => {
                      addressRequest.current += 1
                      setLoadingAddress(false)
                      setAddressError('')
                      set('address', e.target.value)
                    }}
                    placeholder="Alamat otomatis terisi setelah memilih titik peta. Tambahkan nomor rumah, RT/RW, dan patokan..." />
                  {errors.address && <div className="err">{errors.address}</div>}
                </div>
              </div>
            )}

            <div>
              <label className="lbl">Pilihan Parfum *</label>
              <select className="inp" value={form.perfume} onChange={e => set('perfume', e.target.value)}>
                <option value="">Pilih Aroma Parfum...</option>
                {catalog.perfumes.map(perfume => <option key={perfume}>{perfume}</option>)}
              </select>
              {errors.perfume && <div className="err">{errors.perfume}</div>}
            </div>
            <div>
              <label className="lbl">Catatan Khusus Pakaian</label>
              <textarea className="inp" rows={1} value={form.note} onChange={e => set('note', e.target.value)} placeholder="Tambahkan catatan khusus pakaian jika ada..." />
            </div>
          </div>
        </section>

        <section className="card">
          <h2 className="font-bold text-indigo-700 mb-3">2. Input Layanan</h2>
          <div className="flex gap-1 bg-slate-50 rounded-lg p-1 mb-3">
            {[['kiloan', 'Kiloan'], ['satuan', 'Satuan']].map(([value, label]) => (
              <button key={value} type="button" onClick={() => setTab(value)}
                className={`flex-1 rounded-md py-2 text-sm font-semibold ${tab === value ? 'bg-indigo-600 text-white' : 'text-slate-500'}`}>
                {label}
              </button>
            ))}
          </div>

          {tab === 'kiloan' ? (
            <>
              <label className="lbl">INPUT BOBOT CUCIAN (KILOAN)</label>
              <div className="flex items-center gap-2 mb-3">
                <input className="inp text-xl font-bold max-w-48" inputMode="decimal" value={weight}
                  onChange={e => { if (isDecimalInput(e.target.value)) setWeight(e.target.value) }} placeholder="0,00" />
                <span className="text-xs text-slate-500">KG</span>
              </div>
              {errors.weight && <div className="err mb-2">{errors.weight}</div>}
              <div className="grid sm:grid-cols-3 gap-3">
                {catalog.kiloan.map(service => {
                  const selected = form.cart.some(item => item.key === service.id)
                  return (
                    <button type="button" key={service.id} onClick={() => addKiloan(service)}
                      className={`group text-left rounded-xl border-2 p-3 transition-colors ${selected ? 'border-indigo-500 bg-indigo-50' : 'border-slate-100 hover:border-indigo-300'}`}>
                      <div className="flex items-start justify-between gap-2">
                        <b className="text-sm">{service.name}</b>
                        <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-indigo-600">{service.unit}</span>
                      </div>
                      <div className="text-xs text-slate-500">{service.desc}</div>
                      <div className="mt-2 text-sm font-bold">{rp(service.price)} <span className="text-xs font-normal">/{service.unit}</span></div>
                      <div className={`mt-2 text-center transition-colors ${selected ? 'btn' : 'btn2 group-hover:!bg-indigo-200 group-hover:!border-indigo-200 group-hover:!text-indigo-800'}`}>
                        {selected ? '✓ Terpilih' : 'Pilih Layanan'}
                      </div>
                    </button>
                  )
                })}
              </div>
            </>
          ) : (
            <div className="grid sm:grid-cols-3 gap-3">
              {catalog.satuan.map(category => (
                <button type="button" key={category.cat} onClick={() => setSatuan(category.cat)}
                  className="group text-left rounded-xl border-2 border-slate-100 hover:border-indigo-300 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <b className="text-sm">{category.cat}</b>
                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-indigo-600">{category.unit}</span>
                  </div>
                  <div className="text-xs text-slate-500">{category.items.map(item => item.name).join(', ')}</div>
                  <div className="mt-2 text-sm font-bold">
                    {rp(Math.min(...category.items.map(item => item.price)))} - {rp(Math.max(...category.items.map(item => item.price)))} /{category.unit}
                  </div>
                  <div className="btn2 mt-2 text-center transition-colors group-hover:!bg-indigo-200 group-hover:!border-indigo-200 group-hover:!text-indigo-800">Pilih Layanan</div>
                </button>
              ))}
            </div>
          )}

          <h3 className="font-bold mt-5 mb-2">Keranjang Belanja</h3>
          {form.cart.length ? form.cart.map(item => (
            <div key={item.key} className="flex items-center justify-between border rounded-lg p-2 mb-2 text-sm">
              <div>
                <b>{item.name}</b> <span className="text-[10px] bg-indigo-100 text-indigo-700 rounded px-1">{item.type}</span>
                <div className="text-xs text-slate-500">{item.qty} {item.unit} × {rp(item.price)}</div>
              </div>
              <div className="flex items-center gap-3">
                <b>{rp(Math.round(item.price * item.qty))}</b>
                <button type="button" aria-label="Hapus" onClick={() => setForm(prev => ({
                  ...prev, cart: prev.cart.filter(entry => entry.key !== item.key), qrisAmount: null
                }))}>
                  <Trash2 size={15} className="text-red-500" />
                </button>
              </div>
            </div>
          )) : (
            <div className="text-center text-sm text-slate-400 py-6 border border-dashed rounded-lg">
              Keranjang Belanja Kosong. Pilih layanan untuk menambah transaksi.
            </div>
          )}
          {errors.cart && <div className="err">{errors.cart}</div>}
          <div className="flex justify-between bg-indigo-50 rounded-lg p-3 mt-2 font-bold text-sm">
            <span>TOTAL TAGIHAN</span><span className="text-indigo-700">{rp(totals.total)}</span>
          </div>
        </section>

        <section className="card">
          <h2 className="font-bold text-indigo-700 mb-3">3. Pembayaran</h2>
          {editing ? (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800 mb-3">
              Pembayaran lama dipertahankan. Status: <b>{editing.payment?.status === 'lunas' ? 'LUNAS' : 'BELUM LUNAS'}</b>.
              Perubahan nominal pesanan yang sudah lunas membutuhkan penyesuaian backend.
            </div>
          ) : (
            <>
              <label className="lbl">Tipe Transaksi Pembayaran</label>
              <div className="flex bg-slate-50 rounded-lg p-1 mb-3">
                {[[false, 'Bayar Sekarang (Lunas)', allowPayNow], [true, 'Bayar Nanti (Saat Ambil / COD)', allowPayLater]].filter(([, , ok]) => ok).map(([value, label]) => (
                  <button key={label} type="button" onClick={() => setForm(prev => ({ ...prev, payLater: value, qrisAmount: null }))}
                    className={`flex-1 rounded-md py-2 text-sm font-semibold ${form.payLater === value ? 'bg-green-600 text-white' : 'text-slate-500'}`}>
                    {label}
                  </button>
                ))}
              </div>
              {!form.payLater && (
                <div className="grid sm:grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className="lbl">Pilih Metode Bayar</label>
                    <div className="flex bg-slate-50 rounded-lg p-1">
                      {[['tunai', 'Tunai / Cash', allowCash], ['qris', 'QRIS', allowQris]].filter(([, , ok]) => ok).map(([value, label]) => (
                        <button key={value} type="button" onClick={() => setForm(prev => ({ ...prev, method: value, qrisAmount: null }))}
                          className={`flex-1 rounded-md py-1.5 text-sm ${form.method === value ? 'bg-white shadow font-semibold' : 'text-slate-500'}`}>
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {form.method === 'tunai' ? (
                    <div>
                      <label className="lbl">Nominal Uang Diterima (Rp)</label>
                      <input className="inp w-full" inputMode="numeric" value={form.received}
                        onChange={e => set('received', onlyDigits(e.target.value))} placeholder="0" />
                      {shortfall > 0 && <div role="alert" className="mt-1 text-xs font-bold text-red-600">{shortfallText}</div>}
                    </div>
                  ) : (
                    <div>
                      <label className="lbl">Konfirmasi Pembayaran QRIS</label>
                      <label className="flex items-center gap-2 text-sm rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                        <input type="checkbox" checked={qrisConfirmed} disabled={totals.total <= 0}
                          onChange={e => set('qrisAmount', e.target.checked ? totals.total : null)} />
                        Dana {rp(totals.total)} sudah diterima
                      </label>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          <label className="lbl">Pilihan Diskon / Promo</label>
          <DiscountSelect value={form.discountId} onChange={value => set('discountId', value)}
            discounts={catalog.discounts} subtotal={totals.subtotal} />
          {form.cart.length > 0 && !totals.discOk && <div className="err">Syarat promo belum terpenuhi.</div>}
          {errors.pay && <div className="err">{errors.pay}</div>}
          <div className="flex flex-wrap justify-between gap-2 bg-slate-50 rounded-lg p-3 mt-3 text-sm font-bold">
            <span>TAGIHAN: <span className="text-indigo-700">{rp(totals.total)}</span></span>
            {!editing && (shortfall > 0
              ? <span className="bg-red-100 text-red-700 rounded px-2">{shortfallText}</span>
              : <span className="bg-green-100 text-green-700 rounded px-2">KEMBALIAN KASIR: {rp(change)}</span>
            )}
          </div>
          <div className="flex items-center justify-between mt-3">
            {!editing && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.notify} onChange={e => set('notify', e.target.checked)} />
                Kirim Notifikasi WhatsApp
              </label>
            )}
            <button type="button" className="btn" disabled={busy} onClick={submit}>
              {busy ? 'Menyimpan...' : editing ? 'Update Pesanan' : session ? 'Selesai & Cetak Nota' : 'Masuk untuk Menyimpan'}
            </button>
          </div>
        </section>
      </div>

      <aside className="space-y-3 lg:sticky lg:top-20 lg:max-h-[calc(100vh-9.5rem)] lg:overflow-y-auto">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800 print:hidden">Pratinjau Struk</div>
        <Receipt order={draft} printable={!saved} />
        <button type="button" className="btn2 w-full flex items-center justify-center gap-2" disabled={!form.cart.length} onClick={() => window.print()}>
          <Printer size={14} /> Cetak Ulang Nota
        </button>
      </aside>

      <StickyFooter>
        <span>Kasir: <b>{cashierName}</b></span>
        <button type="button" className="btn2 text-red-600 flex items-center justify-center gap-2 !py-1.5" onClick={() => setConfirmReset(true)}>
          <RotateCcw size={14} /> Reset Form
        </button>
      </StickyFooter>

      {satuan && <SatuanModal cat={catalog.satuan.find(item => item.cat === satuan)} onClose={() => setSatuan(null)} onAdd={addSatuan} />}
      {confirmReset && (
        <Modal title="Reset Form?" onClose={() => setConfirmReset(false)}>
          <p className="text-sm text-slate-500">Data transaksi yang belum disimpan akan dihapus.</p>
          <div className="flex justify-end gap-2 mt-4">
            <button className="btn2" onClick={() => setConfirmReset(false)}>Batal</button>
            <button className="btn bg-red-600 hover:bg-red-700" onClick={() => { setConfirmReset(false); reset() }}>Ya, Reset Form</button>
          </div>
        </Modal>
      )}
      {saved && (
        <Modal title="Transaksi Tersimpan" wide>
          <div className="flex items-center gap-2 text-green-700 text-sm mb-3">
            <Check size={16} /> Nota {saved.invoice} masuk ke Riwayat dan Antrean.
          </div>
          <Receipt order={saved} printable />
          {form.notify && (
            <div className="mt-3 text-xs bg-green-50 border border-green-200 rounded-lg p-2">
              <a className="btn inline-block" href={waLink(saved)} target="_blank" rel="noreferrer">Buka WhatsApp</a>
              {' '}Pesan BELUM terkirim sampai Anda menekan Kirim di WhatsApp.
            </div>
          )}
          <div className="flex gap-2 mt-3">
            <button className="btn2 flex-1" onClick={() => window.print()}>Cetak Nota</button>
            <button className="btn flex-1" onClick={reset}>Kembali ke Transaksi</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function SatuanModal({ cat, onClose, onAdd }) {
  const [quantities, setQuantities] = useState({})
  const [error, setError] = useState('')

  return (
    <Modal title={`Pilihan Layanan — ${cat.cat}`} onClose={onClose}>
      {cat.items.map(item => (
        <div key={item.id} className="flex items-center justify-between py-2 border-b text-sm">
          <div>
            <b>{item.name}</b>
            <div className="text-xs text-slate-500">{rp(item.price)} /{cat.unit}</div>
          </div>
          <input className="inp w-24" type="number" min="0" step={cat.unit === 'm²' ? '0.1' : '1'}
            value={quantities[item.id] || ''} placeholder="0"
            onChange={e => setQuantities(prev => ({ ...prev, [item.id]: e.target.value }))} />
        </div>
      ))}
      {error && <div className="err">{error}</div>}
      <div className="flex justify-end gap-2 mt-4">
        <button className="btn2" onClick={onClose}>Batal</button>
        <button className="btn" onClick={() => { if (!onAdd(quantities)) setError('Isi jumlah lebih besar dari nol.') }}>
          + Tambahkan ke Keranjang
        </button>
      </div>
    </Modal>
  )
}
