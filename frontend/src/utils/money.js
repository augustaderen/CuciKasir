export const rp = n => 'Rp ' + Math.round(n||0).toLocaleString('id-ID')

// ---------- Diskon ----------
// Aturan: syarat min. transaksi dihitung dari subtotal layanan (belum termasuk biaya express/kurir).
// Potongan persen bisa dibatasi dengan maxDisc. Hasil dibatasi agar total tidak negatif.
export function discountState(d, subtotal) {
  if (!d || !d.value) return { ok:true }
  if (d.minTotal && subtotal < d.minTotal) return { ok:false, reason:`Min. transaksi ${rp(d.minTotal)}` }
  return { ok:true }
}

// Rupiah: semua hasil dibulatkan ke integer.
export function calc({ items, speed, delivery, discount, deliveryFee }) {
  const subtotal = items.reduce((s,i)=>s+Math.round(i.price*i.qty),0)
  const extra = speed ? speed.fee : 0
  const ship = delivery==='kurir' ? deliveryFee : 0
  const st = discountState(discount, subtotal)
  const raw = !st.ok ? 0 : discount.type==='pct' ? Math.round(subtotal*discount.value/100) : discount.value
  const capped = discount.maxDisc ? Math.min(raw, discount.maxDisc) : raw
  const disc = Math.min(capped, subtotal+extra+ship)
  return { subtotal, extra, ship, disc, discOk: st.ok, total: Math.max(0, subtotal+extra+ship-disc) }
}

// ---------- Input angka ----------
export const onlyDigits = v => String(v ?? '').replace(/\D/g, '')
// Bobot/jumlah: maks. 3 digit bulat + 2 desimal, pemisah koma atau titik. Dipakai untuk MEMBLOKIR ketikan huruf/simbol.
export const isDecimalInput = v => /^\d{0,3}([.,]\d{0,2})?$/.test(v)
export const isQtyInput = (v, unit) => unit === 'pcs' ? /^\d{0,3}$/.test(v) : isDecimalInput(v)

// ---------- Telepon ----------
export const normPhone = v => String(v ?? '').replace(/\D/g,'').replace(/^0/,'').replace(/^62/,'')
export const validPhone = v => /^8\d{8,12}$/.test(normPhone(v))
const groupPhone = d => [d.slice(0,3), d.slice(3,7), d.slice(7)].filter(Boolean).join('-')
export const fmtWa = v => '+62 ' + groupPhone(normPhone(v))      // +62 812-3456-7890
export const fmtLocal = v => '0' + groupPhone(normPhone(v))      // 0812-3456-7890

// ---------- Tanggal ----------
export const fmtDate = iso => new Date(iso).toLocaleString('id-ID',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
export const sameDay = (a,b) => new Date(a).toDateString()===new Date(b).toDateString()
const two = n => String(n).padStart(2,'0')
export const fmtTime = iso => { const d = new Date(iso); return `${two(d.getHours())}:${two(d.getMinutes())}` }
// "Hari ini, 17:00" / "Besok, 12:00" / "14 Nov, 09:00"
export function fmtRel(iso) {
  if (!iso) return '-'
  const d = new Date(iso), n = new Date()
  const diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5)
  const label = diff === 0 ? 'Hari ini' : diff === 1 ? 'Besok' : diff === -1 ? 'Kemarin' : d.toLocaleDateString('id-ID', { day:'2-digit', month:'short' })
  return `${label}, ${fmtTime(iso)}`
}
