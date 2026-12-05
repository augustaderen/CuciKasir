import { useEffect, useMemo, useState } from 'react'
import { Bike, Clock, Truck, CheckCircle2, ListChecks, Search, Copy, Send, MapPin, Hourglass, UserRound, FileText } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { DEMO } from '../services'
import { rp, fmtTime, fmtDate, fmtLocal, sameDay } from '../utils/money'
import { deliveryStage, STAGE_LABEL } from '../utils/delivery'
import { buildCourierMessage, courierWaLink, mapsLink, codAmount } from '../utils/whatsapp'
import Modal from '../components/Modal'

const STAGE_CLS = { proses:'bg-amber-100 text-amber-700', siap:'bg-indigo-100 text-indigo-700', dikirim:'bg-purple-100 text-purple-700', selesai:'bg-green-100 text-green-700' }
const GREEN = 'bg-emerald-600 hover:bg-emerald-700'
const REFRESH_MS = 30000

export default function Delivery() {
  const { session, orders, catalog: C, setStatus, canMove, assignCourier, sendToCourier, finishDelivery, refresh } = useApp()
  const [tab, setTab] = useState('all'), [q, setQ] = useState(''), [codFor, setCodFor] = useState(null), [proof, setProof] = useState(null), [notice, setNotice] = useState('')
  const couriers = C.couriers || []
  const courierOf = o => couriers.find(c => c.id === o.dispatch?.courierId)

  // Auto-refresh tiap 30 detik (di mode API memuat ulang dari backend).
  useEffect(() => { const t = setInterval(refresh, REFRESH_MS); return () => clearInterval(t) }, [refresh])

  const list = useMemo(() => orders.map(o => ({ o, st: deliveryStage(o) })).filter(x => x.st), [orders])
  const count = s => list.filter(x => x.st === s).length
  const active = count('proses') + count('siap') + count('dikirim')
  const deliveredToday = list.filter(x => x.st === 'selesai' && x.o.dispatch?.deliveredAt && sameDay(x.o.dispatch.deliveredAt, Date.now())).length
  const rows = list.filter(({ o, st }) => (tab === 'all' || st === tab)
    && (!q || `${o.invoice} ${o.customer.name} ${o.address}`.toLowerCase().includes(q.toLowerCase())))

  const copyFormat = async o => {
    try { await navigator.clipboard.writeText(buildCourierMessage(o, courierOf(o))); setNotice(`Format pengantaran ${o.invoice} disalin.`) }
    catch { setNotice('Gagal menyalin. Izinkan akses clipboard atau salin manual.') }
  }
  const dispatchNow = o => {
    const c = courierOf(o); if (!c) return
    window.open(courierWaLink(o, c), '_blank', 'noopener')   // dibuka langsung dari klik agar tidak diblokir browser
    sendToCourier(o)
    setNotice(`WhatsApp ke ${c.name} dibuka. Pesan BELUM terkirim sampai Anda menekan Kirim di WhatsApp.`)
  }
  const finish = o => codAmount(o) > 0 ? setCodFor(o) : finishDelivery(o)

  const Stat = ({ l, v, unit, sub, icon: I, tone }) => <div className="card">
    <div className="flex items-start justify-between"><div className="text-[11px] font-semibold tracking-wide text-slate-500">{l}</div><span className={`w-7 h-7 grid place-items-center rounded-lg ${tone}`}><I size={15}/></span></div>
    <div className="mt-2 text-2xl font-bold">{v} <span className="text-sm font-normal text-slate-500">{unit}</span></div>
    <div className="text-xs text-slate-400">{sub}</div></div>

  const TABS = [['all','Semua Pesanan',list.length,ListChecks],['proses','Pesanan Diproses',count('proses'),Clock],['siap','Siap Diantar',count('siap'),FileText],['dikirim','Sedang Diantar',count('dikirim'),Truck],['selesai','Selesai Diantar',count('selesai'),CheckCircle2]]

  const actions = ({ o, st }) => {
    if (st === 'proses') return <>
      <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-400"><Hourglass size={13}/>Menunggu Dapur</span>
      <button className="btn" disabled={!(o.status === 'proses' && canMove(o, 'siap'))} title={o.status === 'masuk' ? 'Proses cucian dulu di menu Antrean' : ''} onClick={() => setStatus(o, 'siap')}>Siap Antar</button></>
    if (st === 'siap') return <>
      <button className="btn2 flex items-center gap-1.5" onClick={() => copyFormat(o)}><Copy size={14}/>Salin Format</button>
      <select className="inp w-auto !py-2" aria-label="Pilih kurir" value={o.dispatch?.courierId || ''} onChange={e => e.target.value && assignCourier(o, e.target.value)}>
        <option value="">Pilih Kurir...</option>{couriers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <button className={`btn flex items-center gap-1.5 ${GREEN}`} disabled={!courierOf(o)} onClick={() => dispatchNow(o)}><Send size={14}/>Kirim ke Kurir</button></>
    if (st === 'dikirim') return <>
      <button className="btn2 flex items-center gap-1.5" onClick={() => copyFormat(o)}><Copy size={14}/>Salin Format</button>
      <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700"><Truck size={14}/>Sedang Dikirim</span>
      <button className="btn flex items-center gap-1.5" onClick={() => finish(o)}><CheckCircle2 size={14}/>Selesai Diantar</button></>
    return <button className="btn2 flex items-center gap-1.5" onClick={() => setProof(o)}><FileText size={14}/>Lihat Bukti</button>
  }

  return <div className="space-y-4">
    <div className="card !p-4 flex items-center gap-3">
      <span className="w-10 h-10 grid place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Bike size={20}/></span>
      <h1 className="font-bold text-xl">Pengantaran & Dispatch Kurir (WhatsApp)</h1></div>

    <div className="grid sm:grid-cols-3 gap-3">
      <Stat l="PESANAN DIPROSES" v={count('proses')} unit="Nota" sub="Sedang dikerjakan dapur" icon={Clock} tone="bg-amber-50 text-amber-500"/>
      <Stat l="DALAM PERJALANAN" v={count('dikirim')} unit="Tugas" sub="Sedang menuju lokasi" icon={Bike} tone="bg-indigo-50 text-indigo-600"/>
      <Stat l="TERKIRIM" v={deliveredToday} unit="Selesai" sub="Diterima hari ini" icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600"/></div>

    <div className="flex flex-wrap items-center gap-3">
      <div className="flex flex-wrap gap-1 rounded-xl bg-indigo-50 p-1">{TABS.map(([v, l, c, I]) =>
        <button key={v} onClick={() => setTab(v)} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold ${tab === v ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:bg-white/60'}`}>
          <I size={14}/>{l}<span className={`rounded-full px-1.5 text-[10px] ${tab === v ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'}`}>{c}</span></button>)}</div>
      <div className="relative flex-1 min-w-56"><Search size={14} className="absolute left-2.5 top-3 text-slate-400"/>
        <input className="inp pl-8" placeholder="Cari nama pelanggan, no. nota, atau alamat..." value={q} onChange={e => setQ(e.target.value)}/></div></div>

    {notice && <div role="status" className="flex justify-between rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800">{notice}<button onClick={() => setNotice('')} aria-label="Tutup">✕</button></div>}

    <div className="space-y-2.5">{rows.map(r => {
      const { o, st } = r, cod = codAmount(o), c = courierOf(o)
      return <div key={o.id} className="card !p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <b className="text-sm">#{o.invoice}</b>
            <span className="text-slate-400">• {fmtTime(o.createdAt)} WIB</span>
            <span className={`rounded-full px-2 py-0.5 font-semibold ${STAGE_CLS[st]}`}>{STAGE_LABEL[st]}</span>
            {cod > 0 ? <span className="rounded-full bg-red-100 px-2 py-0.5 font-bold text-red-600">COD: {rp(cod)}</span>
              : <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-700">LUNAS</span>}
            {c && <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700"><Bike size={12}/>{c.name}</span>}
          </div>
          <div className="mt-1 text-sm"><b>{o.customer.name}</b> <span className="text-slate-500">• {fmtLocal(o.customer.phone)}</span></div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-slate-500"><span>{o.address || '-'}</span>
            <a className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline" href={mapsLink(o)} target="_blank" rel="noreferrer"><MapPin size={12}/>Lihat Maps</a></div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">{actions(r)}</div>
      </div>
    })}
      {!rows.length && <div className="card text-center text-slate-400 py-10">{session ? 'Tidak ada pesanan pengantaran pada filter ini.' : 'Masuk dengan kode kasir untuk melihat pesanan pengantaran.'}</div>}</div>

    <div className="card !p-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-1 text-xs text-slate-600">
      <span>Kasir: <b>{session?.cashier?.name || '-'}</b></span>
      <span>Outlet: <b>{session ? `${session.outlet.name} (${session.outlet.branch})` : '-'}</b></span>
      <span>WhatsApp: <b>{DEMO ? 'Manual (wa.me)' : 'Via backend'}</b></span>
      <span className="font-semibold text-indigo-700">Status Pengantaran: {active} Pesanan Aktif</span>
      <span>Auto-refresh {REFRESH_MS / 1000} dtk</span></div>

    {codFor && <Modal title="Selesai Diantar (COD)" onClose={() => setCodFor(null)}>
      <p className="text-sm text-slate-600">Nota #{codFor.invoice} belum lunas. Pastikan kurir sudah menerima uang <b>{rp(codAmount(codFor))}</b> dari {codFor.customer.name}.</p>
      <div className="flex justify-end gap-2 mt-4"><button className="btn2" onClick={() => setCodFor(null)}>Batal</button>
        <button className={`btn ${GREEN}`} onClick={() => { finishDelivery(codFor, { cod: true }); setCodFor(null) }}>Ya, Selesai & Tandai Lunas</button></div></Modal>}

    {proof && <Modal title={`Bukti Pengantaran #${proof.invoice}`} onClose={() => setProof(null)}>
      <dl className="text-sm space-y-1.5">
        <div className="flex justify-between gap-3"><dt className="text-slate-500">Penerima</dt><dd className="font-semibold">{proof.customer.name}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-slate-500">Alamat</dt><dd className="text-right">{proof.address || '-'}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-slate-500">Kurir</dt><dd className="inline-flex items-center gap-1 font-semibold"><UserRound size={13}/>{courierOf(proof)?.name || '-'}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-slate-500">Dikirim</dt><dd>{proof.dispatch?.sentAt ? fmtDate(proof.dispatch.sentAt) : '-'}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-slate-500">Diterima</dt><dd>{proof.dispatch?.deliveredAt ? fmtDate(proof.dispatch.deliveredAt) : '-'}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-slate-500">Pembayaran</dt><dd className="font-semibold">{proof.payment.status === 'lunas' ? 'Lunas' : 'Belum lunas'}</dd></div></dl>
      <p className="mt-3 rounded-lg bg-slate-50 p-2 text-xs text-slate-500">Foto/tanda tangan bukti belum tersedia di versi ini; menunggu kontrak API backend.</p>
      <div className="flex justify-end mt-4"><button className="btn2" onClick={() => setProof(null)}>Tutup</button></div></Modal>}
  </div>
}