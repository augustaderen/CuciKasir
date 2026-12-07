import { CheckCircle2, XCircle, Store, Bike, WashingMachine, Zap, Shirt, BedDouble } from 'lucide-react'
import { STATUSES } from '../mocks/data'

const C = { masuk:'bg-slate-100 text-slate-600', proses:'bg-indigo-50 text-indigo-700', siap:'bg-purple-100 text-purple-700', selesai:'bg-green-100 text-green-700', batal:'bg-red-100 text-red-700' }
const ICON = { selesai: CheckCircle2, batal: XCircle }

// icon=true → pill besar dengan ikon (dipakai di Riwayat)
export const StatusBadge = ({ s, icon }) => {
  const I = icon ? ICON[s] : null
  return <span className={`inline-flex items-center gap-1 rounded-full text-xs font-semibold ${icon ? 'px-3 py-1' : 'px-2 py-0.5'} ${C[s]}`}>{I && <I size={13}/>}{STATUSES[s]}</span>
}

const METHOD = { tunai:'Tunai', qris:'QRIS', transfer:'Transfer' }
// "• Lunas • Tunai"  /  "• Belum Lunas • COD"
export const PayBadge = ({ p, delivery }) => {
  const ok = p.status === 'lunas'
  const m = p.method === 'nanti' ? (delivery === 'kurir' ? 'COD' : 'Bayar Nanti') : (METHOD[p.method] ?? p.method)
  return <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${ok ? 'text-emerald-600' : 'text-amber-600'}`}>
    <span className={`w-1.5 h-1.5 rounded-full ${ok ? 'bg-emerald-500' : 'bg-amber-500'}`}/>{ok ? 'Lunas' : 'Belum Lunas'} • {m}</span>
}

// Chip cara pengambilan: Ambil di Outlet / Antar Kurir
export const PickupChip = ({ d }) => d === 'kurir'
  ? <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 text-amber-800 px-2.5 py-1 text-xs font-medium whitespace-nowrap"><Bike size={14}/>Antar Kurir</span>
  : <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 text-indigo-700 px-2.5 py-1 text-xs font-medium whitespace-nowrap"><Store size={14}/>Ambil di Outlet</span>

// Ikon kecil untuk jenis layanan (Express = petir, satuan tidur = bed, setrika = kemeja, lainnya = mesin cuci)
export const ServiceTile = ({ o }) => {
  const first = o.items[0]?.name || ''
  const [I, cls] = o.speed?.fee > 0 ? [Zap, 'bg-amber-50 text-amber-600']
    : /setrika/i.test(first) ? [Shirt, 'bg-indigo-50 text-indigo-600']
    : /bed|selimut/i.test(first) ? [BedDouble, 'bg-indigo-50 text-indigo-600']
    : [WashingMachine, 'bg-indigo-50 text-indigo-600']
  return <span className={`w-9 h-9 shrink-0 grid place-items-center rounded-lg ${cls}`}><I size={18}/></span>
}
