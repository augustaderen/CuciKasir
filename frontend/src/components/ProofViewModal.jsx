import { Camera, CreditCard, CheckCircle2 } from 'lucide-react'
import Modal from './Modal'
import { fmtDate } from '../utils/money'

const Ok = ({ children }) => <div className="mt-2 flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 py-1.5 text-[11px] font-semibold text-emerald-700"><CheckCircle2 size={12}/>{children}</div>
const Warn = ({ children }) => <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 py-1.5 text-center text-[11px] font-semibold text-amber-700">{children}</div>

// Satu foto + keterangan; bila foto belum ada tampil ikon penanda.
const Slot = ({ tag, caption, icon: Icon, src, status }) => <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600">{tag}</span>
  <div className="mt-2 grid h-36 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-white">
    {src ? <img src={src} alt={caption} className="h-full w-full object-cover"/>
      : <span className="flex flex-col items-center gap-1.5 text-slate-500"><Icon size={26}/><b className="text-xs">{caption}</b></span>}</div>
  {status}</div>

// Pop-up "Lihat Bukti" di tab Pengantaran (hanya baca).
export default function ProofViewModal({ order, courier, onClose }) {
  const proof = order.dispatch?.proof, lunas = order.payment.status === 'lunas'
  const received = !!proof?.photoReceipt
  const payOk = !!proof?.photoPayment
  const complete = received && lunas && (payOk || !proof.cod)
  const n = (received ? 1 : 0) + (payOk ? 1 : 0)
  return <Modal xl title="Bukti Penerimaan & Pembayaran" subtitle={`Pesanan #${order.invoice} • Pelanggan: ${order.customer.name}`} onClose={onClose}>
    <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-sm sm:grid-cols-2">
      <div><div className="text-[11px] text-slate-500">Kurir Pengantar</div><b>{courier?.name || '-'}</b></div>
      <div><div className="text-[11px] text-slate-500">Diterima Oleh</div><b>{proof?.receivedBy || order.customer.name}</b></div>
      <div><div className="text-[11px] text-slate-500">Waktu Selesai Antar</div><b className="text-emerald-600">{order.dispatch?.deliveredAt ? `${fmtDate(order.dispatch.deliveredAt)} WIB` : '-'}</b></div>
      <div><div className="text-[11px] text-slate-500">Alamat Tujuan</div><b>{order.address || '-'}</b></div>
    </div>

    <div className="mt-4 mb-2 flex items-center justify-between">
      <h4 className="text-sm font-bold text-slate-800">Dokumentasi Bukti Terlampir ({n} Foto)</h4>
      {complete ? <span className="flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700"><CheckCircle2 size={12}/>Lengkap & Terverifikasi</span>
        : <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">Belum lengkap</span>}
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <Slot tag="1. Bukti Penerima Paket" caption="Foto Serah Terima Pelanggan" icon={Camera} src={proof?.photoReceipt}
        status={received ? <Ok>Paket Diterima Lengkap</Ok> : <Warn>Foto belum diunggah</Warn>}/>
      <Slot tag="2. Bukti Pembayaran" caption="Foto Nota & Bukti Lunas" icon={CreditCard} src={proof?.photoPayment}
        status={payOk ? <Ok>Pembayaran Terverifikasi</Ok> : lunas ? <Ok>Lunas (tanpa foto bukti)</Ok> : <Warn>Belum lunas</Warn>}/>
    </div>
    <button className="btn mt-4 w-full !py-3" onClick={onClose}>Tutup Bukti</button>
  </Modal>
}
