import { http, setAuthToken } from './http'
import { issueInvoice } from '../utils/invoice'
import { OUTLETS, DEMO_CASHIERS, KILOAN, SATUAN, SPEEDS, PERFUMES, DISCOUNTS, DELIVERY_FEE, SEED, PERMISSIONS, COURIERS } from '../mocks/data'
export const DEMO = import.meta.env.VITE_DEMO_MODE !== 'false'
const LS = { orders:'ck_orders', session:'ck_session' }
const ordKey = id => `ck_orders_${id}`
function migrate() {
  const old = read(LS.orders, null); if (!old) return
  const by = {}; old.forEach(o => (by[o.outlet?.id || 'OUT-01'] ||= []).push(o))
  Object.entries(by).forEach(([id, list]) => { const cur = read(ordKey(id), []); const ids = new Set(cur.map(x => x.id)); write(ordKey(id), [...cur, ...list.filter(x => !ids.has(x.id))]) })
  write('ck_orders_legacy_backup', old); localStorage.removeItem(LS.orders)
}
const read = (k,d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k,v) => localStorage.setItem(k, JSON.stringify(v))
const wait = v => new Promise(r => setTimeout(() => r(v), 80))

// ---------- DEMO (simulasi lokal) ----------
const demo = {
  async login(code) {
    const c = DEMO_CASHIERS.find(x => x.code === code.trim().toUpperCase())
    if (!c) throw new Error('Kode unik kasir tidak ditemukan.')
    const s = { cashier: c, outlet: OUTLETS[c.code] }
    write(LS.session, s); return wait(s)
  },
  async restore() { return read(LS.session, null) },
  async logout() { localStorage.removeItem(LS.session) },
  async catalog() { return wait({ kiloan:KILOAN, satuan:SATUAN, speeds:SPEEDS, perfumes:PERFUMES, discounts:DISCOUNTS, deliveryFee:DELIVERY_FEE, couriers:COURIERS, permissions:PERMISSIONS.kasir }) },
  // Data per outlet: ck_orders_<outletId>. Migrasi aman dari key lama `ck_orders` (tanpa duplikasi, backup disimpan).
  async listOrders(outletId) {
    migrate()
    let o = read(ordKey(outletId), null)
    if (!o) { o = outletId === OUTLETS['KSR-8492'].id ? SEED : []; write(ordKey(outletId), o) }
    return wait(o)
  },
  async createOrder(order) {
    const k = ordKey(order.outlet.id), cur = read(k, [])
    if (cur.some(x => x.id === order.id || x.invoice === order.invoice)) throw new Error('Transaksi duplikat ditolak.')
    write(k, [order, ...cur]); return wait(order)
  },
  async updateOrder(outletId, id, patch) {
    const o = read(ordKey(outletId), []).map(x => x.id === id ? { ...x, ...patch } : x); write(ordKey(outletId), o); return wait(o)
  },
  nextInvoice(outletId, orders) { return issueInvoice(outletId, orders, localStorage) },
  // Bukti pengantaran: di DEMO foto disimpan sebagai data URL (sudah dikompres) di localStorage.
  async uploadProof(_orderId, p) { return wait({ photoReceipt: p.photoReceipt, photoPayment: p.photoPayment || null }) },
  async notify() { return { mode:'manual' } }, // DEMO: pengguna kirim sendiri lewat tautan wa.me
}

// ---------- API (kerangka; path BELUM final, lihat API_INTEGRATION.md) ----------
const api = {
  async login(code) { const { data } = await http.post('/auth/cashier-login', { code }); setAuthToken(data.token); return data },
  async restore() { return null },
  async logout() { await http.post('/auth/logout').catch(()=>{}); setAuthToken(null) },
  async catalog() { const { data } = await http.get('/catalog'); return data },
  async listOrders() { const { data } = await http.get('/orders'); return data }, // backend memfilter outlet dari sesi/token
  async createOrder(o) { const { data } = await http.post('/transactions', o); return data },
  async updateOrder(_outletId, id, patch) { await http.patch(`/orders/${id}`, patch); return api.listOrders() },
  async notify(o) { const { data } = await http.post('/notifications/whatsapp', { transactionId:o.id }); return data }, // via backend; token WA tidak di frontend
  nextInvoice: () => null, // nomor nota dibuat backend
  // DRAFT kontrak: POST multipart ke /orders/:id/delivery-proof → { photo_receipt_url, photo_payment_url? }
  async uploadProof(orderId, p) {
    const fd = new FormData()
    fd.append('received_by', p.receivedBy)
    fd.append('photo_receipt', await (await fetch(p.photoReceipt)).blob(), 'receipt.jpg')
    if (p.photoPayment) fd.append('photo_payment', await (await fetch(p.photoPayment)).blob(), 'payment.jpg')
    const { data } = await http.post(`/orders/${orderId}/delivery-proof`, fd)
    return { photoReceipt: data.photo_receipt_url, photoPayment: data.photo_payment_url ?? null }
  },
}
export const svc = DEMO ? demo : api
