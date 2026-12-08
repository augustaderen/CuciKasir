import { rp, fmtDate, fmtLocal, normPhone } from './money.js'

const WA_TPL_KEY = 'ck_wa_templates'

function renderCustomTemplate(id, vars) {
  try {
    if (typeof localStorage === 'undefined') return null
    const saved = JSON.parse(localStorage.getItem(WA_TPL_KEY) || 'null')
    const tpl = saved?.[id]
    if (!tpl || typeof tpl !== 'string') return null
    return tpl.replace(/\{([a-z_]+)\}/g, (_, k) => (vars[k] != null ? String(vars[k]) : `{${k}}`))
  } catch {
    return null
  }
}

// ---------- Pesan ke pelanggan ----------
// Kalimat status: berubah mengikuti status pesanan (poin: keterangan "pesanan sudah selesai").
export function statusLine(o) {
  const kurir = o.delivery === 'kurir'
  if (o.status === 'selesai') return '✅ Pesanan Anda sudah SELESAI dan sudah diterima. Terima kasih telah mencuci di tempat kami!'
  if (o.status === 'siap') return `✅ Pesanan Anda sudah SELESAI dan ${kurir ? 'segera kami antar ke alamat Anda' : 'siap diambil di outlet'}.`
  if (o.status === 'batal') return 'Pesanan ini telah dibatalkan.'
  return 'Pesanan Anda sudah kami terima dan sedang diproses.'
}
export function buildWaMessage(o) {
  const lunas = o.payment.status === 'lunas'
  const selesai = o.status === 'siap' || o.status === 'selesai'
  const custom = renderCustomTemplate(selesai ? 2 : 1, {
    nama_pelanggan: o.customer?.name || '-',
    no_nota: o.invoice || '-',
    daftar_layanan: (o.items || []).map(i => `${i.name} ${i.qty} ${i.unit}`).join(', '),
    total_bayar: rp(o.totals?.total || 0),
    status_bayar: lunas ? 'LUNAS' : 'BELUM LUNAS',
    estimasi_selesai: o.eta ? fmtDate(o.eta) : '-',
    nama_toko: o.outlet?.name || 'Cahaya Laundry',
    jenis_pengambilan: o.delivery === 'kurir' ? 'Antar Kurir' : 'Ambil di Outlet',
    nama_kurir: o.dispatch?.courierName || 'Kurir',
  })
  if (custom) return custom
  return [`Halo ${o.customer.name}, terima kasih telah mencuci di ${o.outlet.name}.`, statusLine(o),
    `No. Nota: ${o.invoice}`, `Layanan: ${o.items.map(i => `${i.name} ${i.qty} ${i.unit}`).join(', ')}`,
    `Total: ${rp(o.totals.total)}`, `Pembayaran: ${lunas ? 'LUNAS' : 'BELUM LUNAS'}`,
    selesai ? null : `Estimasi selesai: ${o.eta ? fmtDate(o.eta) : '-'}`].filter(Boolean).join('\n')
}
export const waLink = o => `https://wa.me/62${normPhone(o.customer.phone)}?text=${encodeURIComponent(buildWaMessage(o))}`

// ---------- Pengantaran / kurir ----------
export const mapsLink = o => o.location
  ? `https://www.google.com/maps?q=${o.location.lat},${o.location.lng}`
  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.address || '')}`

// Jumlah yang harus ditagih kurir (COD). 0 jika sudah lunas.
export const codAmount = o => o.payment.status === 'lunas' ? 0 : Math.max(0, o.totals.total - (o.payment.paid || 0))

// Pengingat wajib kurir. Ubah isi daftar ini sesuai aturan outlet (nanti bisa diambil dari backend).
export const COURIER_REMINDERS = [
  'Cek jumlah & kondisi cucian sebelum berangkat.',
  'Hubungi pelanggan saat tiba atau jika alamat sulit ditemukan.',
  'Serahkan cucian hanya kepada pelanggan / penerima yang sah.',
  'Foto bukti serah terima WAJIB diunggah di aplikasi setelah selesai diantar.',
  'Laporkan kendala (alamat salah, pelanggan tidak ada) ke outlet segera.',
]
export function buildCourierMessage(o, courier) {
  const cod = codAmount(o)
  const custom = renderCustomTemplate(4, {
    nama_kurir: courier?.name || 'Kurir',
    no_nota: o.invoice || '-',
    nama_pelanggan: o.customer?.name || '-',
    no_hp: fmtLocal(o.customer?.phone || ''),
    alamat: o.address || '-',
    link_maps: mapsLink(o),
    status_bayar: cod > 0 ? 'COD (Belum Lunas)' : 'LUNAS',
    nominal_cod: cod > 0 ? rp(cod) : '',
  })
  if (custom) return custom
  const reminders = [...COURIER_REMINDERS, ...(cod > 0 ? [`COD: tagih ${rp(cod)}, foto bukti pembayaran WAJIB, lalu setor ke outlet.`] : [])]
  return [
    `*PENGANTARAN CUCIAN*${courier ? ` — untuk ${courier.name}` : ''}`,
    `Nota: ${o.invoice}`,
    `Outlet: ${o.outlet.name}`,
    `Pelanggan: ${o.customer.name}`,
    `WhatsApp: ${fmtLocal(o.customer.phone)}`,
    `Alamat: ${o.address || '-'}`,
    `Maps: ${mapsLink(o)}`,
    `Pembayaran: ${cod > 0 ? `COD — tagih ${rp(cod)}` : 'LUNAS (tidak perlu menagih)'}`,
    o.note ? `Catatan: ${o.note}` : null,
    '',
    '*PENGINGAT WAJIB KURIR*',
    ...reminders.map((t, i) => `${i + 1}. ${t}`),
  ].filter(x => x !== null).join('\n')
}
export const courierWaLink = (o, courier) => `https://wa.me/62${normPhone(courier.phone)}?text=${encodeURIComponent(buildCourierMessage(o, courier))}`

// ==========================================
// TEMPLATE WHATSAPP GRUP KURIR
// ==========================================

export function buildCourierGroupMessage(order) {
  const outletName = order.outlet?.name || 'Laundry'
  const invoice = order.invoice || '-'
  const customer = order.customer?.name || '-'

  const phone = order.customer?.phone
    ? String(order.customer.phone).replace(/\D/g, '')
    : '-'

  const details = (order.items || [])
    .map(item => `${item.name} (${item.qty} ${item.unit})`)
    .join(', ') || '-'

  const address = order.address || '-'

  const hasLocation =
    Number.isFinite(Number(order.location?.lat)) &&
    Number.isFinite(Number(order.location?.lng)) &&
    order.location?.lat != null &&
    order.location?.lng != null

  const mapsQuery = hasLocation
    ? `${order.location.lat},${order.location.lng}`
    : address

  const maps = address === '-' && !hasLocation
    ? '-'
    : `https://maps.google.com/?q=${encodeURIComponent(mapsQuery)}`

  const total = Number(order.totals?.total || 0)
  const paid = Number(order.payment?.paid || 0)
  const remaining = Math.max(0, total - paid)

  const isPaid = order.payment?.status === 'lunas'

  const paymentStatus = isPaid
    ? '*LUNAS*'
    : '*COD (Belum Lunas)*'

  const formatRupiah = value =>
    `Rp ${value.toLocaleString('id-ID')}`

  const custom = renderCustomTemplate(3, {
    no_nota: invoice,
    nama_pelanggan: customer,
    no_hp: phone,
    alamat: address,
    link_maps: maps,
    status_bayar: isPaid ? 'LUNAS' : 'COD (Belum Lunas)',
    nominal_cod: !isPaid ? formatRupiah(remaining) : '',
  })
  if (custom) return custom

  return [
    `🛵 *TUGAS PENGANTARAN — ${outletName.toUpperCase()}*`,
    '',
    'Halo *Tim Kurir*, berikut detail pesanan siap antar yang harus segera diproses ke alamat pelanggan:',
    '',
    `• *No. Nota:* #${invoice}`,
    `• *Pelanggan:* ${customer}`,
    `• *No. WA Pelanggan:* ${phone}`,
    `• *Detail Paket:* ${details}`,
    `• *Alamat Tujuan:* ${address}`,
    `• *Maps Pin:* ${maps}`,
    `• *Status Tagihan:* ${paymentStatus}`,
    ...(!isPaid
      ? [`• *Nominal COD:* ${formatRupiah(remaining)}`]
      : []),
    '',
    '⚠️ *PENGINGAT WAJIB KURIR:*',
    '1. Harap kirimkan *FOTO BUKTI PENERIMA* (paket diterima pelanggan/resepsionis kost) di ruang chat ini.',
    '2. Jika status *COD*, wajib lampirkan *FOTO BUKTI UANG TUNAI* sebelum tombol selesaikan order ditekan.',
    '',
    'Terima kasih, hati-hati di jalan! 🙏🛵',
    '',
    `_Silakan balas *AMBIL #${invoice}* bagi kurir yang merapat._`
  ].join('\n')
}
