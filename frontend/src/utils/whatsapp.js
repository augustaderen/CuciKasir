import { rp, fmtDate, fmtLocal, normPhone } from './money.js'

// ---------- Pesan ke pelanggan ----------
export function buildWaMessage(o) {
  const lunas = o.payment.status === 'lunas'
  return [`Halo ${o.customer.name}, terima kasih telah mencuci di ${o.outlet.name}.`,
    `No. Nota: ${o.invoice}`, `Layanan: ${o.items.map(i => `${i.name} ${i.qty} ${i.unit}`).join(', ')}`,
    `Total: ${rp(o.totals.total)}`, `Pembayaran: ${lunas ? 'LUNAS' : 'BELUM LUNAS'}`,
    `Estimasi selesai: ${o.eta ? fmtDate(o.eta) : '-'}`].join('\n')
}
export const waLink = o => `https://wa.me/62${normPhone(o.customer.phone)}?text=${encodeURIComponent(buildWaMessage(o))}`

// ---------- Pengantaran / kurir ----------
export const mapsLink = o => o.location
  ? `https://www.google.com/maps?q=${o.location.lat},${o.location.lng}`
  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.address || '')}`

// Jumlah yang harus ditagih kurir (COD). 0 jika sudah lunas.
export const codAmount = o => o.payment.status === 'lunas' ? 0 : Math.max(0, o.totals.total - (o.payment.paid || 0))

export function buildCourierMessage(o, courier) {
  const cod = codAmount(o)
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
  ].filter(Boolean).join('\n')
}
export const courierWaLink = (o, courier) => `https://wa.me/${String(courier.phone).replace(/\D/g, '')}?text=${encodeURIComponent(buildCourierMessage(o, courier))}`