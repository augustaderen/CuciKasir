import { http, setAuthToken } from './http'
import { issueInvoice } from '../utils/invoice'
import { validateProofImage } from '../utils/proof'
import {
  OUTLETS,
  DEMO_CASHIERS,
  KILOAN,
  SATUAN,
  SPEEDS,
  PERFUMES,
  DISCOUNTS,
  DELIVERY_FEE,
  SEED,
  PERMISSIONS,
  COURIERS
} from '../mocks/data'

export const DEMO = import.meta.env.VITE_DEMO_MODE !== 'false'

const LS = {
  orders: 'ck_orders',
  session: 'ck_session'
}

const API_SESSION = 'ck_kasir_api_session'

const ordKey = id => `ck_orders_${id}`

function migrate() {
  const old = read(LS.orders, null)
  if (!old) return

  const by = {}

  old.forEach(o => (
    by[o.outlet?.id || 'OUT-01'] ||= []
  ).push(o))

  Object.entries(by).forEach(([id, list]) => {
    const cur = read(ordKey(id), [])
    const ids = new Set(cur.map(x => x.id))

    write(
      ordKey(id),
      [...cur, ...list.filter(x => !ids.has(x.id))]
    )
  })

  write('ck_orders_legacy_backup', old)
  localStorage.removeItem(LS.orders)
}

const read = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d
  } catch {
    return d
  }
}

const write = (k, v) =>
  localStorage.setItem(k, JSON.stringify(v))

const readSess = (k, d) => {
  try {
    return JSON.parse(sessionStorage.getItem(k)) ?? d
  } catch {
    return d
  }
}

const writeSess = (k, v) => {
  try {
    sessionStorage.setItem(k, JSON.stringify(v))
  } catch {
    // ignore
  }
}

const wait = v => new Promise(r => setTimeout(() => r(v), 80))

// ==================================================
// DEMO (SIMULASI LOKAL)
// ==================================================

const demo = {
  async login(code) {
    const c = DEMO_CASHIERS.find(
      x => x.code === code.trim().toUpperCase()
    )

    if (!c) {
      throw new Error('Kode unik kasir tidak ditemukan.')
    }

    const s = {
      cashier: c,
      outlet: OUTLETS[c.code]
    }

    write(LS.session, s)

    return wait(s)
  },

  async restore() {
    return read(LS.session, null)
  },

  async logout() {
    localStorage.removeItem(LS.session)
  },

  async catalog() {
    return wait({
      kiloan: KILOAN,
      satuan: SATUAN,
      speeds: SPEEDS,
      perfumes: PERFUMES,
      discounts: DISCOUNTS,
      deliveryFee: DELIVERY_FEE,
      couriers: COURIERS,
      permissions: PERMISSIONS.kasir
    })
  },

  async listOrders(outletId) {
    migrate()

    let o = read(ordKey(outletId), null)

    if (!o) {
      o = outletId === OUTLETS['KSR-8492'].id
        ? SEED
        : []

      write(ordKey(outletId), o)
    }

    return wait(o)
  },

  async createOrder(order) {
    const k = ordKey(order.outlet.id)
    const cur = read(k, [])

    if (
      cur.some(
        x => x.id === order.id ||
             x.invoice === order.invoice
      )
    ) {
      throw new Error('Transaksi duplikat ditolak.')
    }

    write(k, [order, ...cur])

    return wait(order)
  },

  async updateOrder(outletId, id, patch) {
    const o = read(ordKey(outletId), []).map(
      x => x.id === id
        ? { ...x, ...patch }
        : x
    )

    write(ordKey(outletId), o)

    return wait(o)
  },

  nextInvoice(outletId, orders) {
    return issueInvoice(
      outletId,
      orders,
      localStorage
    )
  },

  // Bukti pengantaran pada mode DEMO
  async uploadProof(_orderId, p) {
    return wait({
      photoReceipt: p.photoReceipt,
      photoPayment: p.photoPayment || null
    })
  },

  async lookupCustomer(phone) {
    const target = normalizePhone(phone)

    if (target.length < 9) return null

    const all = Object.values(OUTLETS).flatMap(
      o => read(ordKey(o.id), [])
    )

    const hit = all.find(
      o => normalizePhone(o.customer?.phone) === target
    )

    if (!hit) return null

    return {
      customer_name: hit.customer.name,
      customer_phone: target,
      customer_address: hit.address || '',
      latitude: hit.location?.lat ?? null,
      longitude: hit.location?.lng ?? null
    }
  },

  async notify() {
    return { mode: 'manual' }
  },
}

// ==================================================
// API LARAVEL (PRODUKSI / SUPABASE)
// ==================================================

const STATUS_FROM_API = {
  antrean: 'masuk',
  proses: 'proses',
  selesai: 'siap',
  diantar: 'siap',
  diambil: 'selesai',
  batal: 'batal'
}

const STATUS_TO_API = {
  masuk: 'antrean',
  proses: 'proses',
  siap: 'selesai',
  selesai: 'diambil',
  batal: 'batal'
}

const DEFAULT_OUTLET = {
  id: 'OUT-01',
  code: 'Outlet 01',
  name: 'Cahaya Laundry',
  branch: 'Pusat',
  address: 'Jl. Surya Utama No. 45, Jebres, Surakarta',
  phone: '081234567890',
  logo: null
}

// ==================================================
// MAPPING DATA ORDER DARI BACKEND
// ==================================================

function mapOrderFromApi(o, fallbackOutlet = DEFAULT_OUTLET) {
  const subtotal = Number(o.subtotal || 0)
  const extra = Number(o.express_surcharge || 0)
  const ship = Number(o.delivery_fee || 0)
  const total = Number(
    o.total_amount || subtotal + extra + ship
  )

  const isPaid = o.payment_status === 'lunas'

  const speed = o.service_type === 'express'
    ? SPEEDS[1]
    : SPEEDS[0]

  const courierId = o.courier_id
    ? String(o.courier_id)
    : ''

  // ==================================================
  // FILE UPLOAD SECURITY - SKD
  // Membaca kedua foto dari database backend.
  // Mendukung URL Supabase dan storage lokal Laravel.
  // ==================================================

  const getProofUrl = path => {
    if (!path) return null

    const raw = String(path)

    if (raw.startsWith('verified:')) {
      return null
    }

    if (
      raw.startsWith('https://') ||
      raw.startsWith('http://')
    ) {
      return raw
    }

    const apiOrigin = new URL(
      http.defaults.baseURL || '/api',
      window.location.origin
    ).origin

    return `${apiOrigin}/storage/${raw}`
  }

  const receiptUrl = getProofUrl(
    o.delivery_proof_path
  )

  const paymentUrl = getProofUrl(
    o.payment_proof_path
  )

  const proofObj = receiptUrl
    ? {
        photoReceipt: receiptUrl,
        photoPayment: paymentUrl
      }
    : null

  let dispatch = null

  if (o.delivery_type === 'antar_jemput') {
    if (o.status === 'diantar') {
      dispatch = {
        courierId,
        status: 'dikirim',
        sentAt: o.updated_at,
        proof: proofObj
      }
    } else if (o.status === 'diambil') {
      dispatch = {
        courierId,
        status: 'diantar',
        deliveredAt: o.wa_picked_sent_at || o.updated_at,
        proof: proofObj
      }
    } else if (courierId) {
      dispatch = {
        courierId,
        status: 'belum',
        proof: proofObj
      }
    }
  }

  return {
    id: String(o.id),

    invoice: o.invoice_number,

    createdAt: o.created_at ||
      new Date().toISOString(),

    cashier: o.user?.name || 'Kasir',

    outlet: fallbackOutlet,

    customer: {
      name: o.customer_name,
      phone: o.customer_phone
    },

    delivery: o.delivery_type === 'antar_jemput'
      ? 'kurir'
      : 'outlet',

    address: o.customer_address || '',

    location:
      o.latitude != null &&
      o.longitude != null
        ? {
            lat: Number(o.latitude),
            lng: Number(o.longitude)
          }
        : null,

    speed,

    perfume: 'Ocean Fresh',

    note: o.delivery_notes || '',

    items: (o.items || []).map(it => ({
      key: it.product_id,

      name: it.product?.name ||
        `Layanan #${it.product_id}`,

      qty: Number(it.quantity),

      price: Number(it.unit_price),

      unit: it.product?.unit || 'kg',

      type: (it.product?.unit || 'kg') === 'kg'
        ? 'Kiloan'
        : 'Satuan',
    })),

    totals: {
      subtotal,
      extra,
      ship,
      disc: 0,
      total
    },

    payment: {
      status: isPaid ? 'lunas' : 'belum',
      method: isPaid ? 'tunai' : 'nanti',
      paid: isPaid ? total : 0,
      change: 0
    },

    status: STATUS_FROM_API[o.status] || 'masuk',

    dispatch,

    // Kedua foto berasal dari database
    proof: proofObj,

    eta: o.deadline_at || o.created_at,
  }
}

// ==================================================
// PENGATURAN OUTLET
// ==================================================

function outletFromSettings(s) {
  if (!s) return DEFAULT_OUTLET

  return {
    ...DEFAULT_OUTLET,

    name: s.outlet_name ||
      DEFAULT_OUTLET.name,

    address: s.outlet_address ||
      DEFAULT_OUTLET.address,

    phone: s.outlet_phone ||
      DEFAULT_OUTLET.phone,

    logo: s.logo_data || null,

    footer: s.receipt_footer || '',
  }
}

// ==================================================
// MAPPING KATALOG LAYANAN
// ==================================================

function mapCatalogFromApi(
  services,
  settings,
  couriersApi
) {
  const kiloan = []
  const byCat = {}

  ;(services || []).forEach(p => {
    const unit = p.unit || 'kg'

    if (unit === 'kg') {
      kiloan.push({
        id: p.id,
        name: p.name,
        desc: p.category?.name || 'Cuci Kiloan',
        price: Number(p.price),
        unit
      })
    } else {
      const cat = p.category?.name ||
        'Layanan Satuan'

      if (!byCat[cat]) {
        byCat[cat] = {
          cat,
          unit,
          items: []
        }
      }

      byCat[cat].items.push({
        id: p.id,
        name: p.name,
        price: Number(p.price)
      })
    }
  })

  const couriers = (couriersApi || []).length
    ? couriersApi.map(c => ({
        id: String(c.id),
        name: c.name,
        phone: String(c.phone || '').replace(/\D/g, '')
      }))
    : COURIERS

  if (settings?.ui_config?.chat_templates) {
    try {
      localStorage.setItem(
        'ck_wa_templates',
        JSON.stringify(
          settings.ui_config.chat_templates
        )
      )
    } catch {
      // ignore
    }
  }

  return {
    kiloan: kiloan.length
      ? kiloan
      : KILOAN,

    satuan: Object.values(byCat).length
      ? Object.values(byCat)
      : SATUAN,

    speeds: SPEEDS,

    perfumes: PERFUMES,

    discounts: DISCOUNTS,

    deliveryFee: DELIVERY_FEE,

    maxDeliveryRadiusKm: Number(
      settings?.max_delivery_radius_km || 5
    ),

    outlet: outletFromSettings(settings),

    transConfig: settings?.ui_config?.trans_config || {
      pickupOutlet: true,
      pickupCourier: true,
      payNow: true,
      payLater: true,
      methodCash: true,
      methodQris: true
    },

    couriers,

    permissions: PERMISSIONS.kasir,
  }
}

// ==================================================
// NORMALISASI NOMOR TELEPON
// ==================================================

function normalizePhone(phone) {
  let digits = String(phone || '').replace(/\D/g, '')

  if (digits.startsWith('62')) {
    digits = '0' + digits.slice(2)
  } else if (digits && !digits.startsWith('0')) {
    digits = '0' + digits
  }

  return digits
}

// ==================================================
// API SERVICE
// ==================================================

const api = {

  // LOGIN KASIR

  async login(code) {
    const cleanCode = (
      typeof code === 'string'
        ? code
        : code?.code || ''
    ).trim().toUpperCase()

    const { data } = await http.post(
      '/auth/cashier-login',
      { code: cleanCode }
    )

    const token = data.access_token

    setAuthToken(token)

    const u = data.user || {}

    const settingsRes = await http.get(
      '/settings'
    ).catch(() => ({
      data: { data: null }
    }))

    const session = {
      token,

      cashier: {
        id: u.id,
        code: u.cashier_code || cleanCode,
        name: u.name || u.email,
        email: u.email,
        role: u.role
      },

      outlet: outletFromSettings(
        settingsRes?.data?.data
      ),
    }

    writeSess(API_SESSION, session)

    return session
  },

  // RESTORE SESSION

  async restore() {
    const s = readSess(API_SESSION, null)

    if (!s?.token) return null

    setAuthToken(s.token)

    try {
      await http.get('/auth/me')

      const settingsRes = await http.get(
        '/settings'
      ).catch(() => ({
        data: { data: null }
      }))

      const updated = {
        ...s,

        outlet: outletFromSettings(
          settingsRes?.data?.data
        )
      }

      writeSess(API_SESSION, updated)

      return updated

    } catch {
      setAuthToken(null)

      sessionStorage.removeItem(API_SESSION)

      return null
    }
  },

  // LOGOUT

  async logout() {
    await http.post('/auth/logout').catch(() => {})

    setAuthToken(null)

    sessionStorage.removeItem(API_SESSION)
  },

  // KATALOG LAYANAN

  async catalog() {
    const s = readSess(API_SESSION, null)

    if (!s?.token) {
      return {
        kiloan: KILOAN,
        satuan: SATUAN,
        speeds: SPEEDS,
        perfumes: PERFUMES,
        discounts: DISCOUNTS,
        deliveryFee: DELIVERY_FEE,
        maxDeliveryRadiusKm: 5,
        couriers: COURIERS,
        permissions: PERMISSIONS.kasir
      }
    }

    const [svcRes, setRes, courRes] = await Promise.all([
      http.get('/services'),

      http.get('/settings').catch(() => ({
        data: { data: null }
      })),

      http.get('/couriers').catch(() => ({
        data: { data: [] }
      })),
    ])

    return mapCatalogFromApi(
      svcRes?.data?.data || [],
      setRes?.data?.data,
      courRes?.data?.data || []
    )
  },

  // AMBIL DAFTAR TRANSAKSI

  async listOrders() {
    const s = readSess(API_SESSION, null)

    const { data } = await http.get('/orders')

    const rows = Array.isArray(data?.data)
      ? data.data
      : (data?.data?.data || [])

    return rows.map(
      o => mapOrderFromApi(
        o,
        s?.outlet || DEFAULT_OUTLET
      )
    )
  },

  // BUAT TRANSAKSI BARU

  async createOrder(o) {
    const s = readSess(API_SESSION, null)

    const frontTotal = Number(
      o.totals?.total || 0
    )

    const frontPaid = Number(
      o.payment?.paid || 0
    )

    const isLunas = o.payment?.status === 'lunas'

    const payload = {
      customer_name: o.customer?.name?.trim() ||
        'Pelanggan',

      customer_phone: normalizePhone(
        o.customer?.phone
      ),

      customer_address: o.address || null,

      delivery_type: o.delivery === 'kurir'
        ? 'antar_jemput'
        : 'ambil_sendiri',

      latitude: o.location?.lat ?? null,

      longitude: o.location?.lng ?? null,

      delivery_notes: o.note || null,

      service_type: o.speed?.id === 'reg'
        ? 'reguler'
        : 'express',

      items: (o.items || []).map(it => ({
        product_id: Number(it.key) || 1,
        quantity: Number(it.qty) || 1,
        item_notes: it.type || null,
      })),

      payment_status: isLunas
        ? 'lunas'
        : 'belum_lunas',

      paid_amount:
        isLunas &&
        frontPaid > 0 &&
        frontPaid < frontTotal
          ? frontPaid
          : null,
    }

    try {
      const { data } = await http.post(
        '/orders',
        payload
      )

      return mapOrderFromApi(
        data.data,
        s?.outlet || DEFAULT_OUTLET
      )

    } catch (e) {
      const firstErr = Object.values(
        e?.response?.data?.errors || {}
      )[0]?.[0]

      throw new Error(
        firstErr ||
        e?.response?.data?.message ||
        e.message ||
        'Gagal menyimpan transaksi'
      )
    }
  },

  // UPDATE TRANSAKSI

  async updateOrder(_outletId, id, patch) {

    // Foto bukti tidak lagi disimpan di localStorage.
    // Penyimpanan foto dilakukan melalui API uploadProof.

    if (patch.dispatch) {
      const cid = patch.dispatch.courierId
        ? Number(patch.dispatch.courierId)
        : null

      if (patch.dispatch.status === 'dikirim') {
        await http.post(
          `/deliveries/${id}/whatsapp-dispatch`,
          cid ? { courier_id: cid } : {}
        )

      } else if (
        patch.dispatch.status === 'belum' &&
        cid
      ) {
        await http.patch(
          `/orders/${id}/assign-courier`,
          { courier_id: cid }
        )
      }
    }

    if (patch.status || patch.payment) {
      const body = {}

      if (patch.status) {
        body.status =
          STATUS_TO_API[patch.status] ||
          patch.status
      }

      if (patch.payment?.status) {
        body.payment_status =
          patch.payment.status === 'lunas'
            ? 'lunas'
            : 'belum_lunas'
      }

      if (Object.keys(body).length) {
        await http.patch(
          `/orders/${id}/status`,
          body
        )
      }
    }

    if (patch.items) {
      await http.put(
        `/orders/${id}`,
        {
          customer_name:
            patch.customer?.name?.trim() ||
            undefined,

          customer_phone: patch.customer?.phone
            ? normalizePhone(patch.customer.phone)
            : undefined,

          service_type: patch.speed?.id === 'reg'
            ? 'reguler'
            : 'express',

          delivery_type: patch.delivery === 'kurir'
            ? 'antar_jemput'
            : 'ambil_sendiri',

          customer_address: patch.address ?? null,

          latitude: patch.location?.lat ?? null,

          longitude: patch.location?.lng ?? null,

          delivery_notes: patch.note ?? null,

          items: patch.items.map(it => ({
            product_id: Number(it.key) || 1,
            quantity: Number(it.qty) || 1,
            item_notes: it.type || null,
          })),
        }
      )
    }

    return api.listOrders()
  },

  // NOTIFIKASI

  async notify() {
    return { mode: 'manual' }
  },

  // PENCARIAN PELANGGAN

  async lookupCustomer(phone) {
    const clean = normalizePhone(phone)

    if (clean.length < 9) return null

    const { data } = await http.get(
      '/customers/lookup',
      {
        params: { phone: clean }
      }
    )

    return data?.found
      ? data.data
      : null
  },

  nextInvoice: () => null,

  // ==================================================
  // FILE UPLOAD SECURITY - SKD
  // ==================================================
  // 1. Validasi format JPG, JPEG, PNG
  // 2. Validasi MIME type
  // 3. Validasi ukuran maksimal 5 MB
  // 4. Mengirim dua foto ke backend
  // 5. Nama acak UUID dibuat oleh backend
  // 6. Mengambil URL foto dari backend
  // ==================================================

  async uploadProof(orderId, p) {

    if (!p?.photoReceipt) {
      throw new Error(
        'Foto bukti penerima wajib diunggah.'
      )
    }

    try {
      const form = new FormData()

      // Fungsi untuk mempersiapkan dan memvalidasi file

      const prepareFile = async (photo, name) => {

        const res = await fetch(photo)

        if (!res.ok) {
          throw new Error(
            'Foto bukti tidak dapat dibaca.'
          )
        }

        const blob = await res.blob()

        // Format file yang diizinkan

        const extensions = {
          'image/jpeg': 'jpg',
          'image/png': 'png'
        }

        const ext = extensions[blob.type]

        if (!ext) {
          throw new Error(
            'Format foto harus JPG, JPEG, atau PNG.'
          )
        }

        // Membuat objek File

        const file = new File(
          [blob],
          `${name}.${ext}`,
          {
            type: blob.type
          }
        )

        // Validasi keamanan sebelum dikirim

        validateProofImage(file)

        return file
      }

      // ==============================================
      // FOTO BUKTI PENERIMA
      // ==============================================

      const receiptFile = await prepareFile(
        p.photoReceipt,
        `receipt-${orderId}`
      )

      form.append(
        'proof_image',
        receiptFile
      )

      // ==============================================
      // FOTO BUKTI PEMBAYARAN
      // ==============================================

      if (p.photoPayment) {

        const paymentFile = await prepareFile(
          p.photoPayment,
          `payment-${orderId}`
        )

        form.append(
          'payment_image',
          paymentFile
        )
      }

      // ==============================================
      // KIRIM KEDUA FOTO KE BACKEND LARAVEL
      // ==============================================

      const { data } = await http.post(
        `/deliveries/${orderId}/proof`,
        form
      )

      // Mengambil URL kedua foto dari backend

      const result = {
        photoReceipt:
          data?.data?.delivery_proof_url,

        photoPayment:
          data?.data?.payment_proof_url || null,
      }

      // Memastikan foto penerima berhasil disimpan

      if (!result.photoReceipt) {
        throw new Error(
          'Foto penerima gagal disimpan.'
        )
      }

      // Memastikan foto pembayaran berhasil disimpan

      if (
        p.photoPayment &&
        !result.photoPayment
      ) {
        throw new Error(
          'Foto pembayaran gagal disimpan.'
        )
      }

      // Menghapus cache foto lama pada browser.
      // Sumber utama foto sekarang adalah backend.

      try {
        localStorage.removeItem(
          `ck_proof_${orderId}`
        )
      } catch {
        // ignore
      }

      return result

    } catch (error) {

      const firstError = Object.values(
        error?.response?.data?.errors || {}
      )[0]?.[0]

      throw new Error(
        firstError ||
        error?.response?.data?.message ||
        error.message ||
        'Gagal mengunggah foto bukti.'
      )
    }
  },

}

// ==================================================
// EXPORT SERVICE
// ==================================================

export const svc = DEMO ? demo : api