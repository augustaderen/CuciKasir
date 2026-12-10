import { useState } from 'react'
import { CreditCard } from 'lucide-react'
import Modal from './Modal'
import PhotoSlot from './PhotoSlot'
import { rp, fmtDate } from '../utils/money'
import { codAmount } from '../utils/whatsapp'

const ROLES = ['Pemilik', 'Keluarga', 'Satpam / Resepsionis', 'Lainnya']

// Pop-up "Bukti Penerimaan & Serah Terima" — muncul saat tombol "Selesai Diantar" diklik.
// Foto 1 (penerima paket) selalu wajib. Foto 2 (bukti pembayaran) wajib bila pesanan COD (belum lunas).
export default function DeliveryProofModal({ order, courier, onClose, onSubmit }) {
  const cod = codAmount(order), need2 = cod > 0
  const [now] = useState(() => new Date().toISOString())
  const [who, setWho] = useState(order.customer.name), [role, setRole] = useState(ROLES[0])
  const [photoReceipt, setPhotoReceipt] = useState(null), [photoPayment, setPhotoPayment] = useState(null)
  const [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const count = (photoReceipt ? 1 : 0) + (photoPayment ? 1 : 0)
  const ready = !!who.trim() && !!photoReceipt && (!need2 || !!photoPayment)

  const submit = async () => {
    if (!ready || busy) return
    setBusy(true); setErr('')
    try { await onSubmit({ receivedBy: `${who.trim()} (${role})`, photoReceipt, photoPayment }) }
    catch (e) { setErr(e.message || 'Gagal menyimpan bukti.'); setBusy(false) }
  }

  return <Modal xl persistent title="Bukti Penerimaan & Serah Terima" subtitle={`Pesanan #${order.invoice} • Pelanggan: ${order.customer.name}`} onClose={busy ? undefined : onClose}>
    <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-2">
      <div><div className="text-[11px] text-slate-500">Kurir Pengantar</div><b className="text-sm">{courier?.name || '-'}</b></div>
      <div><label className="text-[11px] text-slate-500" htmlFor="recv">Diterima Oleh</label>
        <div className="mt-0.5 flex gap-1.5">
          <input id="recv" className="inp !py-1.5" value={who} onChange={e => setWho(e.target.value)} placeholder="Nama penerima"/>
          <select aria-label="Hubungan penerima" className="inp !w-auto !py-1.5" value={role} onChange={e => setRole(e.target.value)}>{ROLES.map(r => <option key={r}>{r}</option>)}</select></div></div>
      <div className="border-t border-slate-200 pt-2 sm:col-span-2 text-[11px] text-slate-500">Waktu Selesai Antar <b className="ml-2 text-xs text-emerald-600">{fmtDate(now)} WIB</b></div>
    </div>

    {need2 && <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">Pesanan COD: pastikan kurir menerima <b>{rp(cod)}</b>. Pesanan ditandai <b>LUNAS</b> setelah bukti disimpan.</div>}

    <div className="mt-4 mb-2 flex items-center justify-between">
      <h4 className="text-sm font-bold text-slate-800">Upload Dokumentasi Bukti ({need2 ? '2 Foto Wajib' : '1 Foto Wajib, 1 Opsional'})</h4>
      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${ready ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700'}`}>{count}/2 Terunggah</span>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <PhotoSlot step={1} tag="Bukti Penerima Paket" required hint="Foto serah terima di lokasi • JPG/PNG (Maks. 5MB)" value={photoReceipt} onChange={setPhotoReceipt}/>
      <PhotoSlot step={2} tag="Bukti Pembayaran" required={need2} icon={CreditCard} hint="Foto bukti transfer / uang COD • JPG/PNG (Maks. 5MB)" value={photoPayment} onChange={setPhotoPayment}/>
    </div>

    {err && <div role="alert" className="err mt-2">{err}</div>}
    <button className="btn mt-4 w-full !py-3" disabled={!ready || busy} onClick={submit}>{busy ? 'Menyimpan…' : 'Simpan & Verifikasi Bukti'}</button>
  </Modal>
}

