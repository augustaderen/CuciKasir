
import test from 'node:test'
import assert from 'node:assert/strict'

import { issueInvoice } from '../src/utils/invoice.js'
import {
  calc,
  validPhone,
  discountState,
  fmtLocal,
  fmtWa
} from '../src/utils/money.js'

import { deliveryStage } from '../src/utils/delivery.js'

import {
  buildWaMessage,
  waLink,
  buildCourierMessage,
  codAmount,
  courierWaLink,
  mapsRouteLink
} from '../src/utils/whatsapp.js'

// ==========================================
// MOCK LOCAL STORAGE
// ==========================================

const mem = () => {
  const m = {}

  return {
    getItem: k => m[k] ?? null,
    setItem: (k, v) => {
      m[k] = v
    }
  }
}

const day = new Date(2026, 10, 15)

// ==========================================
// TEST NOMOR NOTA
// ==========================================

test('nota unik walau order dihapus/dibalik urutannya', () => {
  const s = mem()
  const orders = []

  const a = issueInvoice('OUT-01', orders, s, day)
  orders.push({ invoice: a })

  const b = issueInvoice('OUT-01', orders, s, day)
  orders.push({ invoice: b })

  orders.shift()

  const c = issueInvoice('OUT-01', orders, s, day)

  assert.deepEqual(
    [a, b, c],
    [
      'INV-20261115-001',
      'INV-20261115-002',
      'INV-20261115-003'
    ]
  )
})

test('counter terpisah per outlet dan hari', () => {
  const s = mem()

  assert.equal(
    issueInvoice('OUT-01', [], s, day),
    'INV-20261115-001'
  )

  assert.equal(
    issueInvoice('OUT-02', [], s, day),
    'INV-20261115-001'
  )

  assert.equal(
    issueInvoice('OUT-01', [], s, new Date(2026, 10, 16)),
    'INV-20261116-001'
  )

  assert.equal(
    issueInvoice('OUT-01', [], s, day),
    'INV-20261115-002'
  )
})

test('melanjutkan dari nota historis', () => {
  const orders = [
    { invoice: 'INV-20261115-007' }
  ]

  assert.equal(
    issueInvoice('OUT-01', orders, mem(), day),
    'INV-20261115-008'
  )
})

// ==========================================
// TEST PERHITUNGAN TRANSAKSI
// ==========================================

test('subtotal + biaya - diskon tidak negatif', () => {
  const d = { type: 'flat', value: 0 }

  const items = [
    { price: 8000, qty: 2.5 }
  ]

  assert.equal(
    calc({
      items,
      speed: { fee: 15000 },
      delivery: 'kurir',
      discount: d,
      deliveryFee: 10000
    }).total,
    45000
  )

  assert.equal(
    calc({
      items,
      speed: null,
      delivery: 'outlet',
      discount: {
        type: 'flat',
        value: 999999
      },
      deliveryFee: 0
    }).total,
    0
  )

  assert.equal(
    calc({
      items,
      speed: null,
      delivery: 'outlet',
      discount: {
        type: 'pct',
        value: 10
      },
      deliveryFee: 0
    }).disc,
    2000
  )
})

// ==========================================
// TEST NOMOR TELEPON
// ==========================================

test('validasi telepon', () => {
  assert.ok(validPhone('0812-3456-7890'))
  assert.ok(!validPhone('123'))
})

test('format telepon', () => {
  assert.equal(
    fmtLocal('8123456789'),
    '0812-3456-789'
  )

  assert.equal(
    fmtWa('0812-3456-7890'),
    '+62 812-3456-7890'
  )
})

// ==========================================
// TEST PESAN WHATSAPP PELANGGAN
// ==========================================

test('pesan WhatsApp', () => {
  const o = {
    customer: {
      name: 'Budi',
      phone: '8123456789'
    },
    outlet: {
      name: 'Berkah Laundry'
    },
    invoice: 'INV-1',
    items: [
      {
        name: 'Cuci Komplit',
        qty: 2,
        unit: 'kg'
      }
    ],
    totals: {
      total: 16000
    },
    payment: {
      status: 'belum'
    },
    eta: null
  }

  assert.match(
    buildWaMessage(o),
    /BELUM LUNAS/
  )

  assert.ok(
    waLink(o).startsWith(
      'https://wa.me/628123456789?text='
    )
  )
})

// ==========================================
// TEST DISKON DAN PROMO
// ==========================================

test('diskon: minimum transaksi dan batas maksimal', () => {
  const items = [
    { price: 10000, qty: 10 }
  ]

  const jumat = {
    type: 'pct',
    value: 15,
    minTotal: 50000,
    maxDisc: 15000
  }

  assert.equal(
    calc({
      items,
      speed: null,
      delivery: 'outlet',
      discount: jumat,
      deliveryFee: 0
    }).disc,
    15000
  )

  const besar = [
    { price: 10000, qty: 20 }
  ]

  assert.equal(
    calc({
      items: besar,
      speed: null,
      delivery: 'outlet',
      discount: jumat,
      deliveryFee: 0
    }).disc,
    15000
  )

  const kecil = [
    { price: 10000, qty: 2 }
  ]

  const r = calc({
    items: kecil,
    speed: null,
    delivery: 'outlet',
    discount: jumat,
    deliveryFee: 0
  })

  assert.equal(r.disc, 0)
  assert.equal(r.discOk, false)
  assert.equal(r.total, 20000)

  assert.equal(
    discountState({
      type: 'flat',
      value: 5000,
      minTotal: 35000
    }, 34999).ok,
    false
  )

  assert.equal(
    discountState({
      type: 'flat',
      value: 5000,
      minTotal: 35000
    }, 35000).ok,
    true
  )
})

// ==========================================
// TEST TAHAP PENGANTARAN
// ==========================================

test('tahap pengantaran', () => {
  const base = {
    delivery: 'kurir',
    status: 'masuk'
  }

  assert.equal(
    deliveryStage({ ...base }),
    'proses'
  )

  assert.equal(
    deliveryStage({
      ...base,
      status: 'proses'
    }),
    'proses'
  )

  assert.equal(
    deliveryStage({
      ...base,
      status: 'siap'
    }),
    'siap'
  )

  assert.equal(
    deliveryStage({
      ...base,
      status: 'siap',
      dispatch: {
        status: 'dikirim'
      }
    }),
    'dikirim'
  )

  assert.equal(
    deliveryStage({
      ...base,
      status: 'selesai',
      dispatch: {
        status: 'diantar'
      }
    }),
    'selesai'
  )

  assert.equal(
    deliveryStage({
      ...base,
      status: 'batal'
    }),
    null
  )

  assert.equal(
    deliveryStage({
      delivery: 'outlet',
      status: 'siap'
    }),
    null
  )
})

// ==========================================
// TEST KURIR DAN COD
// ==========================================

test('format pesan kurir dan COD', () => {
  const o = {
    invoice: 'INV-1',
    outlet: {
      name: 'Berkah'
    },
    customer: {
      name: 'Pak Joko',
      phone: '812-3456-7891'
    },
    address: 'Jl. Affandi',
    location: {
      lat: -7.77,
      lng: 110.38
    },
    note: '',
    totals: {
      total: 45000
    },
    payment: {
      status: 'belum',
      paid: 0
    }
  }

  assert.equal(
    codAmount(o),
    45000
  )

  const m = buildCourierMessage(o, {
    name: 'Budi'
  })

  assert.match(
    m,
    /COD — tagih Rp 45\.000/
  )

  assert.match(
    m,
    /maps\?q=-7\.77,110\.38/
  )

  assert.match(
    m,
    /0812-3456-7891/
  )

  assert.ok(
    courierWaLink(o, {
      name: 'Budi',
      phone: '6281200000001'
    }).startsWith(
      'https://wa.me/6281200000001?text='
    )
  )

  assert.equal(
    codAmount({
      ...o,
      payment: {
        status: 'lunas',
        paid: 45000
      }
    }),
    0
  )
})

// ==========================================
// TEST PESANAN SELESAI
// ==========================================

test('WA pelanggan mencantumkan pesan selesai', () => {
  const base = {
    invoice: 'INV-19',
    outlet: {
      name: 'Berkah'
    },
    customer: {
      name: 'Ibu Sari',
      phone: '8123456789'
    },
    items: [],
    totals: {
      total: 35000
    },
    payment: {
      status: 'lunas'
    },
    eta: null,
    status: 'siap'
  }

  assert.match(
    buildWaMessage({
      ...base,
      delivery: 'outlet'
    }),
    /SUDAH SELESAI.*siap diambil/
  )

  assert.match(
    buildWaMessage({
      ...base,
      delivery: 'kurir'
    }),
    /SUDAH SELESAI.*siap diantar/
  )
})

// ==========================================
// TEST PENGINGAT WAJIB KURIR
// ==========================================

test('pesan memuat pengingat wajib kurir', () => {
  const o = {
    invoice: 'INV-2',
    outlet: {
      name: 'Berkah'
    },
    customer: {
      name: 'Sari',
      phone: '8123456789'
    },
    address: 'Jl. Bunga',
    payment: {
      status: 'lunas',
      paid: 45000
    },
    totals: {
      total: 45000
    }
  }

  assert.match(
    buildCourierMessage(o),
    /PENGINGAT WAJIB KURIR/
  )
})

// ==========================================
// TEST ARAH RUTE GPS
// ==========================================

test('rute GPS dari outlet menuju pelanggan', () => {
  const url = new URL(
    mapsRouteLink({
      outlet: {
        address: 'Jl. Mawar 12'
      },
      address: 'Jl. Anggrek 3',
      location: {
        lat: -7.5,
        lng: 110.8
      }
    })
  )

  assert.equal(
    url.searchParams.get('origin'),
    'Jl. Mawar 12'
  )

  assert.equal(
    url.searchParams.get('destination'),
    '-7.5,110.8'
  )
})
