import { rp, fmtDate, fmtLocal, normPhone } from './money.js'

// ---------- Pesan ke pelanggan ----------
export function buildWaMessage(o) {
  const lunas = o.payment?.status === 'lunas'
  if (o.status === 'siap' || o.status === 'selesai') {
    return [
      `Halo *${o.customer?.name || 'Pelanggan'}*, *pesanan laundry Anda sudah SELESAI* dan ${o.delivery === 'kurir' ? 'siap untuk diantar ke alamat Anda' : 'sudah dapat diambil di outlet'}! ✅`,
      ``,
      `• *Outlet:* ${o.outlet?.name || 'Cahaya Laundry'}`,
      `• *No. Nota:* #${o.invoice}`,
      `• *Layanan:* ${(o.items || []).map(i => `${i.name} ${i.qty} ${i.unit}`).join(', ')}`,
      `• *Total:* ${rp(o.totals?.total || 0)}`,
      `• *Status Pembayaran:* *${lunas ? 'LUNAS' : 'BELUM LUNAS'}*`,
      ``,
      `Terima kasih telah mempercayakan cucian Anda kepada kami! 🙏`,
    ].join('\n')
  }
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
  const payLabel = cod > 0 ? `COD — Tagih ${rp(cod)}` : `LUNAS (${(o.payment?.method || 'Tunai').toUpperCase()}) ✅`
  return [
    `📦 *ORDER SIAP ANTAR — ${o.outlet?.name?.toUpperCase() || 'CAHAYA LAUNDRY'}*`,
    `---------------------------------------`,
    courier ? `• *Kurir:* ${courier.name}` : null,
    `• *No. Nota:* #${o.invoice}`,
    `• *Pelanggan:* ${o.customer?.name || '-'}`,
    `• *No. HP/WA:* ${fmtLocal(o.customer?.phone || '')}`,
    `• *Alamat:* ${o.address || '-'}`,
    `• *Maps:* ${mapsLink(o)}`,
    `• *Tagihan:* *${payLabel}*`,
    `• *Catatan:* ${o.note || 'Paket selesai packing & siap pickup di meja kasir.'}`,
    ``,
    `⚠️ *PENGINGAT WAJIB KURIR:*`,
    `1. Wajib kirimkan *FOTO BUKTI PENERIMA* setelah paket diserahkan.`,
    `2. Jika status *COD*, wajib lampirkan *FOTO BUKTI PEMBAYARAN*.`,
    `---------------------------------------`,
    `_Silakan balas *"AMBIL #${o.invoice}"* bagi kurir yang merapat._`,
  ].filter(v => v !== null).join('\n')
}
export const courierWaLink = (o, courier) => `https://wa.me/${String(courier.phone).replace(/\D/g, '')}?text=${encodeURIComponent(buildCourierMessage(o, courier))}`