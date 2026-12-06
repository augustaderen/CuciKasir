import { useMemo, useState } from 'react'
import { Trash2 } from 'lucide-react'
import Modal from './Modal'
import { calc, rp, isQtyInput } from '../utils/money'

const num = s => Number(String(s).replace(',', '.'))
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

// Mode edit pesanan — hanya untuk status "Antrean Masuk". Bisa ubah berat/jumlah, hapus item, dan catatan.
// Total dihitung ulang dengan aturan yang sama seperti di halaman Transaksi.
export default function EditOrderModal({ order, discounts, deliveryFee, onClose, onSave }) {
  const [rows, setRows] = useState(() => order.items.map(i => ({ ...i, text: String(i.qty).replace('.', ',') })))
  const [note, setNote] = useState(order.note || ''), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const items = useMemo(() => rows.map(({ text, ...i }) => ({ ...i, qty: num(text) })), [rows])
  const valid = items.length > 0 && items.every(i => i.qty > 0)
  const discount = discounts.find(d => d.id === order.discountId) || { type:'flat', value:0 }
  const totals = valid ? calc({ items, speed: order.speed, delivery: order.delivery, discount, deliveryFee }) : order.totals
  const changed = !same(items.map(i => [i.key, i.qty]), order.items.map(i => [i.key, i.qty])) || note !== (order.note || '')
  const paid = order.payment.paid || 0

  const setText = (key, v, unit) => { if (isQtyInput(v, unit)) setRows(rs => rs.map(r => r.key === key ? { ...r, text: v } : r)) }
  const save = async () => {
    if (!valid || !changed || busy) return
    setBusy(true); setErr('')
    // status bayar dihitung ulang terhadap total baru
    const payment = { ...order.payment, status: paid > 0 && paid >= totals.total ? 'lunas' : 'belum', change: Math.max(0, paid - totals.total) }
    try { await onSave({ items, note: note.trim(), totals, payment }) } catch (e) { setErr(e.message || 'Gagal menyimpan.'); setBusy(false) }
  }

  return <Modal wide persistent title="Edit Pesanan" subtitle={`#${order.invoice} • ${order.customer.name} (hanya bisa saat Antrean Masuk)`} onClose={onClose}>
    <div className="space-y-2">{rows.map(r => <div key={r.key} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 p-2.5 text-sm">
      <div className="min-w-0"><b>{r.name}</b> <span className="rounded bg-indigo-100 px-1 text-[10px] text-indigo-700">{r.type}</span>
        <div className="text-xs text-slate-500">{rp(r.price)} /{r.unit}</div></div>
      <div className="flex items-center gap-2">
        <input aria-label={`Jumlah ${r.name}`} className="inp !w-20 !py-1.5 text-right" inputMode="decimal" value={r.text} onChange={e => setText(r.key, e.target.value, r.unit)}/>
        <span className="w-6 text-xs text-slate-500">{r.unit}</span>
        <button type="button" aria-label={`Hapus ${r.name}`} disabled={rows.length === 1} className="disabled:opacity-30" onClick={() => setRows(rs => rs.filter(x => x.key !== r.key))}><Trash2 size={15} className="text-red-500"/></button>
      </div></div>)}</div>
    {!valid && <div className="err">Jumlah/berat setiap item harus lebih besar dari nol.</div>}

    <label className="lbl mt-3" htmlFor="edit-note">Catatan Khusus Pakaian</label>
    <textarea id="edit-note" className="inp" rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder="Tambahkan catatan khusus pakaian jika ada..."/>

    <div className="mt-3 flex items-center justify-between rounded-lg bg-indigo-50 p-3 text-sm font-bold">
      <span>TOTAL TAGIHAN</span>
      <span className="text-indigo-700">{totals.total !== order.totals.total && <s className="mr-2 text-xs font-normal text-slate-400">{rp(order.totals.total)}</s>}{rp(totals.total)}</span></div>
    {paid > 0 && totals.total !== order.totals.total && <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">Pelanggan sudah membayar {rp(paid)}. Total berubah, jadi status bayar dihitung ulang — selesaikan selisihnya dengan pelanggan.</div>}
    {err && <div role="alert" className="err">{err}</div>}
    <div className="mt-4 flex justify-end gap-2"><button className="btn2" onClick={onClose} disabled={busy}>Batal</button>
      <button className="btn" disabled={!valid || !changed || busy} onClick={save}>{busy ? 'Menyimpan…' : 'Simpan Perubahan'}</button></div>
  </Modal>
}
