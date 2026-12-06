import { useState } from 'react'
import { Search, Printer, Clock, FileText, Banknote, QrCode, ClipboardList } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { rp, fmtDate, fmtWa } from '../utils/money'
import { StatusBadge, PayBadge, PickupChip, ServiceTile } from '../components/Badge'
import Receipt from '../components/Receipt'
import Modal from '../components/Modal'
const PER = 5
const fmtQty = q => String(q).replace('.', ',')
const HEAD = [['NO. NOTA & WAKTU','text-left'],['PELANGGAN','text-left'],['LAYANAN','text-left'],['PENGAMBILAN','text-left'],['TOTAL & PEMBAYARAN','text-left'],['STATUS','text-center'],['AKSI','text-center']]

export default function History() {
  const { orders, markPaid } = useApp()
  const [pay, setPay] = useState('all'), [q, setQ] = useState(''), [date, setDate] = useState(''), [page, setPage] = useState(1), [sel, setSel] = useState(null)
  const live = orders.filter(o => o.status !== 'batal')
  const lunas = live.filter(o => o.payment.status === 'lunas'), belum = live.filter(o => o.payment.status !== 'lunas')
  // Kartu ringkasan: nominal Rupiah + jumlah nota (pesanan dibatalkan tidak dihitung)
  const sum = list => list.reduce((s, o) => s + o.totals.total, 0)
  const cash = lunas.filter(o => o.payment.method === 'tunai'), qris = lunas.filter(o => o.payment.method === 'qris')
  const piutang = belum.reduce((s, o) => s + Math.max(0, o.totals.total - (o.payment.paid || 0)), 0)
  const rows = orders.filter(o => (pay==='all' || (pay==='lunas') === (o.payment.status==='lunas'))
    && (!q || (o.invoice + o.customer.name).toLowerCase().includes(q.toLowerCase()))
    && (!date || o.createdAt.slice(0,10) === date || new Date(o.createdAt).toLocaleDateString('en-CA') === date))
  const pages = Math.max(1, Math.ceil(rows.length / PER)), cur = Math.min(page, pages), view = rows.slice((cur-1)*PER, cur*PER)
  const cur_sel = sel && orders.find(o => o.id === sel)
  const Stat = ({ l, v, sub, icon: I, bar, tone, subTone }) => <div className={`flex items-start justify-between rounded-xl border border-slate-100 border-l-4 ${bar} bg-white p-4 shadow-sm`}>
    <div><div className="text-[10px] font-semibold tracking-wide text-slate-500">{l}</div>
      <div className="mt-1 text-xl font-extrabold text-slate-900">{v}</div>
      <div className={`mt-1 text-[10px] font-bold ${subTone}`}>{sub}</div></div>
    <span className={`grid h-8 w-8 place-items-center rounded-lg ${tone}`}><I size={16}/></span></div>
  return <div className="space-y-4">
    <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-100 text-indigo-600"><FileText size={16}/></span>
      <div><h1 className="font-bold text-lg leading-tight">Riwayat Transaksi</h1><p className="text-xs text-slate-500">Rekap transaksi tersimpan, pembayaran, dan progres laundry</p></div></div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <Stat l="TOTAL TRANSAKSI" v={rp(sum(live))} sub={`${live.length} Nota`} icon={FileText} bar="border-l-indigo-500" tone="bg-indigo-50 text-indigo-600" subTone="text-indigo-600"/>
      <Stat l="PEMBAYARAN CASH" v={rp(sum(cash))} sub={`${cash.length} Nota Tunai`} icon={Banknote} bar="border-l-emerald-500" tone="bg-emerald-50 text-emerald-600" subTone="text-emerald-600"/>
      <Stat l="PEMBAYARAN QRIS" v={rp(sum(qris))} sub={`${qris.length} Nota QRIS`} icon={QrCode} bar="border-l-sky-500" tone="bg-sky-50 text-sky-600" subTone="text-sky-600"/>
      <Stat l="BELUM LUNAS" v={rp(piutang)} sub={`${belum.length} Nota COD`} icon={ClipboardList} bar="border-l-amber-500" tone="bg-amber-50 text-amber-600" subTone="text-amber-600"/></div>
    <div className="card !p-3 flex flex-wrap gap-2 items-center">
      {[['all','Semua',orders.length],['lunas','Lunas',lunas.length],['belum','Belum Lunas',belum.length]].map(([v,l,n])=><button key={v} onClick={()=>{setPay(v);setPage(1)}} className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${pay===v?'bg-indigo-600 text-white':'bg-slate-50'}`}>{l} {n}</button>)}
      <div className="relative flex-1 min-w-48"><Search size={14} className="absolute left-2 top-3 text-slate-400"/><input className="inp pl-7" placeholder="Cari nota atau nama pelanggan..." value={q} onChange={e=>{setQ(e.target.value);setPage(1)}}/></div>
      <input type="date" className="inp w-auto" value={date} onChange={e=>{setDate(e.target.value);setPage(1)}}/>
      {(q||date) && <button className="btn2" onClick={()=>{setQ('');setDate('')}}>Hapus filter</button>}</div>

    <div className="card !p-0 overflow-x-auto">
      <table className="w-full text-sm min-w-[980px]">
        <thead><tr className="bg-indigo-50/70 text-[11px] tracking-wider text-slate-500 font-semibold">{HEAD.map(([h,al])=><th key={h} className={`px-4 py-3 ${al}`}>{h}</th>)}</tr></thead>
        <tbody>{view.map(o=>{
          const first = o.items[0], more = o.items.length - 1
          return <tr key={o.id} className="border-t border-slate-100 align-middle hover:bg-slate-50/60">
            <td className="px-4 py-3">
              <button className="font-mono text-xs font-bold text-indigo-600 hover:underline" onClick={()=>setSel(o.id)}>#{o.invoice}</button>
              <div className="mt-1 flex items-center gap-1 text-xs text-slate-500"><Clock size={12}/>{fmtDate(o.createdAt)}</div></td>
            <td className="px-4 py-3"><div className="font-semibold text-slate-800">{o.customer.name}</div><div className="font-mono text-xs text-slate-500">{fmtWa(o.customer.phone)}</div></td>
            <td className="px-4 py-3"><div className="flex items-center gap-2.5"><ServiceTile o={o}/>
              <div className="min-w-0"><div className="text-xs font-semibold text-slate-800">{first.name}{more > 0 && <span className="font-normal text-slate-500"> +{more} lainnya</span>}</div>
                <div className="text-xs text-slate-500">{o.items.map(i=>`${fmtQty(i.qty)} ${i.unit}`).join(' + ')}{o.speed ? ` • ${o.speed.name.split(' (')[0]}` : ''}</div></div></div></td>
            <td className="px-4 py-3"><PickupChip d={o.delivery}/></td>
            <td className="px-4 py-3"><div className="font-mono text-base font-bold text-slate-900">{rp(o.totals.total)}</div><PayBadge p={o.payment} delivery={o.delivery}/></td>
            <td className="px-4 py-3 text-center"><StatusBadge s={o.status} icon/></td>
            <td className="px-4 py-3 text-center"><button aria-label="Cetak ulang" title="Cetak ulang nota" className="icon-btn mx-auto" onClick={()=>{setSel(o.id);setTimeout(()=>window.print(),150)}}><Printer size={16}/></button></td></tr>})}</tbody></table>
      {!view.length && <div className="text-center text-slate-400 py-10">Tidak ada transaksi yang cocok.</div>}
      <div className="flex justify-between items-center p-3 border-t text-xs text-slate-500"><span>Menampilkan {view.length} dari {rows.length} riwayat transaksi</span>
        <div className="flex gap-2 items-center"><button className="btn2" disabled={cur<=1} onClick={()=>setPage(cur-1)}>Sebelumnya</button>{cur}/{pages}<button className="btn2" disabled={cur>=pages} onClick={()=>setPage(cur+1)}>Selanjutnya</button></div></div></div>

    {cur_sel && <Modal title={`Detail #${cur_sel.invoice}`} wide onClose={()=>setSel(null)}>
      <div className="flex gap-2 mb-3 items-center"><StatusBadge s={cur_sel.status} icon/><PayBadge p={cur_sel.payment} delivery={cur_sel.delivery}/></div>
      <Receipt order={cur_sel} printable/>
      <div className="flex gap-2 mt-3"><button className="btn2 flex-1" onClick={()=>window.print()}>Cetak Ulang Nota</button>
        {cur_sel.payment.status!=='lunas' && cur_sel.status!=='batal' && <button className="btn flex-1" onClick={()=>markPaid(cur_sel)}>Tandai Lunas (Tunai)</button>}</div></Modal>}
  </div>
}