// Tahap pengantaran (terpisah dari status pesanan & status bayar).
// proses  : pesanan masih di dapur (status masuk / proses)
// siap    : cucian siap, menunggu kurir ditugaskan
// dikirim : kurir sedang mengantar
// selesai : sudah diterima pelanggan
export const STAGE_LABEL = { proses:'Diproses', siap:'Siap Diantar', dikirim:'Sedang Diantar', selesai:'Selesai Diantar' }

export function deliveryStage(o) {
  if (!o || o.delivery !== 'kurir' || o.status === 'batal') return null
  if (o.dispatch?.status === 'diantar' || o.status === 'selesai') return 'selesai'
  if (o.dispatch?.status === 'dikirim') return 'dikirim'
  if (o.status === 'siap') return 'siap'
  return 'proses'
}
