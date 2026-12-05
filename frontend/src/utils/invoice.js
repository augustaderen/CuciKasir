// Nomor nota DEMO: per outlet + per hari, counter monoton yang disimpan terpisah dari daftar order,
// sehingga tidak bergantung pada jumlah/urutan transaksi dan tidak pernah dipakai ulang.
// API MODE: nomor final harus dari backend.
const pad = n => String(n).padStart(3, '0')
export const ymdLocal = (d = new Date()) => `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`
export function issueInvoice(outletId, orders, storage, now = new Date()) {
  const ymd = ymdLocal(now), key = `ck_seq_${outletId}_${ymd}`, prefix = `INV-${ymd}-`
  const used = orders.filter(o => o.invoice?.startsWith(prefix)).map(o => parseInt(o.invoice.slice(prefix.length), 10) || 0)
  const next = Math.max(Number(storage.getItem(key)) || 0, ...used, 0) + 1
  storage.setItem(key, String(next))
  return prefix + pad(next)
}
