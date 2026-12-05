import test from 'node:test'
import assert from 'node:assert/strict'
import { issueInvoice } from '../src/utils/invoice.js'
import { calc, validPhone } from '../src/utils/money.js'
import { buildWaMessage, waLink } from '../src/utils/whatsapp.js'
const mem = () => { const m = {}; return { getItem:k=>m[k] ?? null, setItem:(k,v)=>{m[k]=v} } }
const day = new Date(2026,10,15)
test('nota unik walau order dihapus/dibalik urutannya', () => {
  const s = mem(), orders = []
  const a = issueInvoice('OUT-01', orders, s, day); orders.push({ invoice:a })
  const b = issueInvoice('OUT-01', orders, s, day); orders.push({ invoice:b })
  orders.shift() // hapus transaksi pertama
  const c = issueInvoice('OUT-01', orders, s, day)
  assert.deepEqual([a,b,c], ['INV-20261115-001','INV-20261115-002','INV-20261115-003'])
})
test('counter terpisah per outlet & hari, aman setelah "refresh" (storage sama)', () => {
  const s = mem()
  assert.equal(issueInvoice('OUT-01', [], s, day), 'INV-20261115-001')
  assert.equal(issueInvoice('OUT-02', [], s, day), 'INV-20261115-001')
  assert.equal(issueInvoice('OUT-01', [], s, new Date(2026,10,16)), 'INV-20261116-001')
  assert.equal(issueInvoice('OUT-01', [], s, day), 'INV-20261115-002')
})
test('melanjutkan dari nota historis yang sudah ada', () => {
  assert.equal(issueInvoice('OUT-01', [{ invoice:'INV-20261115-007' }], mem(), day), 'INV-20261115-008')
})
test('calc: subtotal + biaya - diskon, tidak negatif', () => {
  const d = { type:'flat', value:0 }, items = [{ price:8000, qty:2.5 }]
  assert.equal(calc({ items, speed:{ fee:15000 }, delivery:'kurir', discount:d, deliveryFee:10000 }).total, 45000)
  assert.equal(calc({ items, speed:null, delivery:'outlet', discount:{ type:'flat', value:999999 }, deliveryFee:0 }).total, 0)
  assert.equal(calc({ items, speed:null, delivery:'outlet', discount:{ type:'pct', value:10 }, deliveryFee:0 }).disc, 2000)
})
test('validasi telepon', () => { assert.ok(validPhone('0812-3456-7890')); assert.ok(!validPhone('123')) })
test('pesan WhatsApp', () => {
  const o = { customer:{ name:'Budi', phone:'8123456789' }, outlet:{ name:'Berkah Laundry' }, invoice:'INV-1', items:[{ name:'Cuci Komplit', qty:2, unit:'kg' }], totals:{ total:16000 }, payment:{ status:'belum' }, eta:null }
  assert.match(buildWaMessage(o), /BELUM LUNAS/); assert.ok(waLink(o).startsWith('https://wa.me/628123456789?text='))
})

// ---------- Revisi 2 ----------
import { discountState, fmtLocal, fmtWa } from '../src/utils/money.js'
import { deliveryStage } from '../src/utils/delivery.js'
import { buildCourierMessage, codAmount, courierWaLink } from '../src/utils/whatsapp.js'
test('diskon: min. transaksi & batas maksimal', () => {
  const items = [{ price:10000, qty:10 }] // subtotal 100.000
  const jumat = { type:'pct', value:15, minTotal:50000, maxDisc:15000 }
  assert.equal(calc({ items, speed:null, delivery:'outlet', discount:jumat, deliveryFee:0 }).disc, 15000) // 15% = 15.000 (pas batas)
  const besar = [{ price:10000, qty:20 }]                                                                  // 15% = 30.000 → dipotong ke 15.000
  assert.equal(calc({ items:besar, speed:null, delivery:'outlet', discount:jumat, deliveryFee:0 }).disc, 15000)
  const kecil = [{ price:10000, qty:2 }]                                                                   // di bawah min. → tidak berlaku
  const r = calc({ items:kecil, speed:null, delivery:'outlet', discount:jumat, deliveryFee:0 })
  assert.equal(r.disc, 0); assert.equal(r.discOk, false); assert.equal(r.total, 20000)
  assert.equal(discountState({ type:'flat', value:5000, minTotal:35000 }, 34999).ok, false)
  assert.equal(discountState({ type:'flat', value:5000, minTotal:35000 }, 35000).ok, true)
})
test('format telepon', () => { assert.equal(fmtLocal('8123456789'), '0812-3456-789'); assert.equal(fmtWa('0812-3456-7890'), '+62 812-3456-7890') })
test('tahap pengantaran', () => {
  const base = { delivery:'kurir', status:'masuk' }
  assert.equal(deliveryStage({ ...base }), 'proses')
  assert.equal(deliveryStage({ ...base, status:'proses' }), 'proses')
  assert.equal(deliveryStage({ ...base, status:'siap' }), 'siap')
  assert.equal(deliveryStage({ ...base, status:'siap', dispatch:{ status:'dikirim' } }), 'dikirim')
  assert.equal(deliveryStage({ ...base, status:'selesai', dispatch:{ status:'diantar' } }), 'selesai')
  assert.equal(deliveryStage({ ...base, status:'batal' }), null)
  assert.equal(deliveryStage({ delivery:'outlet', status:'siap' }), null)
})
test('format pesan kurir & COD', () => {
  const o = { invoice:'INV-1', outlet:{ name:'Berkah' }, customer:{ name:'Pak Joko', phone:'812-3456-7891' }, address:'Jl. Affandi', location:{ lat:-7.77, lng:110.38 }, note:'', totals:{ total:45000 }, payment:{ status:'belum', paid:0 } }
  assert.equal(codAmount(o), 45000)
  const m = buildCourierMessage(o, { name:'Budi' })
  assert.match(m, /COD — tagih Rp 45\.000/); assert.match(m, /maps\?q=-7\.77,110\.38/); assert.match(m, /0812-3456-7891/)
  assert.ok(courierWaLink(o, { name:'Budi', phone:'6281200000001' }).startsWith('https://wa.me/6281200000001?text='))
  assert.equal(codAmount({ ...o, payment:{ status:'lunas', paid:45000 } }), 0)
})