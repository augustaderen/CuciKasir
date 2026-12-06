import { rp, fmtDate, fmtLocal, normPhone } from './money.js'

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
export const courierWaLink = (o, courier) => `https://wa.me/${String(courier.phone).replace(/\D/g, '')}?text=${encodeURIComponent(buildCourierMessage(o, courier))}`
