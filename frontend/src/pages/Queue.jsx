import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Clock, MessageCircle, Printer } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { fmtRel, sameDay } from '../utils/money'
import { STATUSES } from '../mocks/data'
import { StatusBadge } from '../components/Badge'
import { waLink } from '../utils/whatsapp'
import Receipt from '../components/Receipt'
import Modal from '../components/Modal'

const GREEN = 'bg-emerald-600 hover:bg-emerald-700'
const fmtQty = q => String(q).replace('.', ',')

export default function Queue() {
  const { orders, setStatus, canMove, canCancel } = useApp()
  const nav = useNavigate()
  const [st, setSt] = useState('all'), [q, setQ] = useState(''), [cancel, setCancel] = useState(null), [print, setPrint] = useState(null)
  const live = orders.filter(o => o.status !== 'batal')
  const n = s => live.filter(o => o.status === s).length
  const today = live.filter(o => ['masuk','proses','siap'].includes(o.status) && sameDay(o.eta, Date.now())).length
  // Tab status + pencarian. "Semua" = semua pesanan kecuali yang dibatalkan (ada di tab Dibatalkan).
  const TABS = [['all','Semua'], ...['masuk','proses','siap','selesai','batal'].map(k => [k, STATUSES[k]])]
  const base = st === 'all' ? orders.filter(o => o.status !== 'batal') : orders.filter(o => o.status === st)
  const rows = base.filter(o => !q || (o.invoice+o.customer.name).toLowerCase().includes(q.toLowerCase()))
  const Stat = ({ l, v, s }) => <div className="card"><div className="text-[11px] font-semibold text-slate-500">{l}</div><div className="text-xl font-bold">{v} <span className="text-xs font-normal text-slate-500">{s}</span></div></div>

  const sendToCourierGroup = (o) => {
    const itemsText = (o.items || []).map(i => `${i.name || 'Layanan'} (${i.qty ?? i.quantity ?? 1} ${i.unit || 'kg'})`).join(' + ') || '-'
    const addr = o.customer?.address || o.customer_address || o.address || ''
    const lat = o.customer?.lat ?? o.latitude
    const lng = o.customer?.lng ?? o.longitude
    const mapsPin = lat && lng
      ? `https://maps.google.com/?q=${lat},${lng}`
      : (addr ? `https://maps.google.com/?q=${encodeURIComponent(addr)}` : '-')
    const payStatus = o.payment_status === 'lunas' || o.paid ? 'LUNAS ✅' : 'COD (Belum Lunas)'
    const msg = [
      `🛵 *TUGAS PENGANTARAN — CAHAYA LAUNDRY*`,
      `Halo *Tim Kurir*, berikut detail pesanan siap antar yang harus segera diproses ke alamat pelanggan:`,
      `• *No. Nota:* #${o.invoice}`,
      `• *Pelanggan:* ${o.customer?.name || o.customer_name || '-'}`,
      `• *No. WA Pelanggan:* ${o.customer?.phone || o.customer_phone || '-'}`,
      `• *Detail Paket:* ${itemsText}`,
      `• *Alamat Tujuan:* ${addr || '-'}`,
      `• *Maps Pin:* ${mapsPin}`,
      `• *Status Tagihan:* *${payStatus}*`,
      ``,
      `⚠️ *PENGINGAT WAJIB KURIR:*`,
      `1. Harap kirimkan *FOTO BUKTI PENERIMA* (paket diterima pelanggan/resepsionis kost) di ruang chat ini.`,
      `2. Jika status *COD*, wajib lampirkan *FOTO BUKTI UANG TUNAI* sebelum tombol selesaikan order ditekan.`,
      ``,
      `Terima kasih, hati-hati di jalan! 🙏🛵`,
      ``,
      `_Silakan balas *AMBIL #${o.invoice}* bagi kurir yang merapat._`,
    ].join('\n')
    navigator.clipboard?.writeText(msg).catch(() => {})
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
  }

  // Tombol utama tiap pesanan (satu per baris), mengikuti hak akses status dari katalog.
  const primary = o => {
    const kurir = o.delivery === 'kurir'
    if (o.status === 'masuk' && canMove(o, 'proses')) return { label:'Proses', run:() => setStatus(o, 'proses') }
    if (o.status === 'proses' && canMove(o, 'siap')) return kurir
      ? { label:'Tugaskan Kurir', run: async () => { await setStatus(o, 'siap'); sendToCourierGroup(o); nav('/kasir/pengantaran') } }
      : { label:'Siap Ambil', cls:GREEN, run:() => setStatus(o, 'siap') }
    if (o.status === 'siap') return kurir
      ? { label: o.dispatch?.status === 'dikirim' ? 'Pantau Kurir' : 'Tugaskan Kurir', run:() => { if (o.dispatch?.status !== 'dikirim') sendToCourierGroup(o); nav('/kasir/pengantaran') } }
      : canMove(o, 'selesai') ? { label:'Tandai Selesai', cls:GREEN, run:() => setStatus(o, 'selesai') } : null
    return null
  }

  // Prioritas: pesanan express yang masih dikerjakan.
  const urgent = o => ['masuk','proses'].includes(o.status) && o.speed?.fee > 0
  const timeLine = o => urgent(o) ? `Deadline: ${fmtRel(o.eta)} (Prioritas)`
    : o.delivery === 'kurir' ? `Antar Kurir • Estimasi Siap: ${fmtRel(o.eta)}`
    : `Estimasi Selesai: ${fmtRel(o.eta)}`

  const printNow = o => { setPrint(o); setTimeout(() => window.print(), 150) }

  return <div className="space-y-4">
    <div><h1 className="font-bold text-lg">Antrean & Tracking Proses Cucian</h1><p className="text-sm text-slate-500">Pantau status pengerjaan dan perbarui progres cucian</p></div>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3"><Stat l="DITERIMA / MASUK" v={n('masuk')} s="Nota"/><Stat l="SEDANG DICUCI / SETRIKA" v={n('proses')} s="Nota"/><Stat l="SIAP DIAMBIL / DIANTAR" v={n('siap')} s="Nota"/><Stat l="DEADLINE HARI INI" v={today} s="Perlu Prioritas"/></div>
    <div className="card !p-2 flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap items-center gap-1">{TABS.map(([v,l]) =>
        <button key={v} onClick={() => setSt(v)} className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${st===v ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}>{l}</button>)}</div>
      <div className="relative ml-auto w-full sm:w-64"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
        <input className="inp !py-1.5 pl-8 text-xs" placeholder="Cari nota atau nama pelanggan..." value={q} onChange={e=>setQ(e.target.value)}/></div></div>

    <div className="space-y-3">{rows.map(o => {
      const act = primary(o)
      return <div key={o.id} className="card !p-3 !rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-bold text-indigo-600">#{o.invoice}</span>
              <span className="text-slate-300">•</span>
              <b className="text-sm">{o.customer.name}</b>
              <StatusBadge s={o.status}/>
            </div>
            <div className={`mt-1 flex flex-wrap items-center gap-1.5 text-xs ${urgent(o) ? 'text-amber-600' : 'text-slate-500'}`}>
              <Clock size={13}/>
              <span>{timeLine(o)}</span>
              <span>• {o.items.map(i => `${i.name} (${fmtQty(i.qty)} ${i.unit})`).join(' • ')}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {act && <button className={`btn ${act.cls || ''}`} onClick={act.run}>{act.label}</button>}
            {['siap', 'selesai'].includes(o.status) && (
              <a href={waLink(o)} target="_blank" rel="noreferrer" aria-label="Kirim WhatsApp ke pelanggan" title="WhatsApp pelanggan"
                className="w-9 h-9 grid place-items-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100"><MessageCircle size={16}/></a>
            )}
            <button className="icon-btn" aria-label="Cetak nota" title="Cetak nota" onClick={() => printNow(o)}><Printer size={16}/></button>
          </div>
        </div>
        {canCancel(o) && <div className="border-t border-slate-100 mt-2.5 pt-2.5">
          <button className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100" onClick={()=>setCancel(o)}>Batalkan</button>
        </div>}
      </div>
    })}
      {!rows.length && <div className="card text-center text-slate-400 py-10">Tidak ada pesanan pada filter ini.</div>}</div>
    <p className="text-xs text-slate-500">Menampilkan {rows.length} dari {base.length} pesanan. Status pesanan terpisah dari status pembayaran.</p>

    {cancel && <Modal title="Batalkan pesanan?" onClose={()=>setCancel(null)}>
      <p className="text-sm text-slate-500">Nota #{cancel.invoice} atas nama {cancel.customer.name} akan dibatalkan.</p>
      <div className="flex justify-end gap-2 mt-4"><button className="btn2" onClick={()=>setCancel(null)}>Tidak</button><button className="btn bg-red-600 hover:bg-red-700" onClick={()=>{setStatus(cancel,'batal');setCancel(null)}}>Ya, Batalkan</button></div></Modal>}
    {print && <Modal title={`Nota #${print.invoice}`} wide onClose={()=>setPrint(null)}>
      <Receipt order={print} printable/>
      <div className="mt-3"><button className="btn w-full" onClick={()=>window.print()}>Cetak Nota</button></div></Modal>}
  </div>
}