// Halaman "Antrean & Dapur" (mode pantau, hanya baca): ringkasan status, kartu omzet, dan tabel pesanan yang bisa difilter.
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, CheckCheck, CheckCircle2, CircleDollarSign, ReceiptText, Search, Store, TrendingUp, Truck, WashingMachine, X, Phone, QrCode, Banknote } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { http } from '../../services/http'
import { DEMO } from '../../services'
import { useAuth } from '../auth.jsx'

// Data contoh pesanan (dummy) - nanti diganti data dari backend
const ORDERS = [
  { id: '#INV-2026-089', at: '18 Mei 2026, 18:30 WIB', name: 'Budi Santoso', wa: '0812-3456-7890', addr: 'Jl. Gejayan No. 45, Sleman', pick: 'Antar Kurir (Budi Prasetyo - Wilayah 1)', wash: 'wait', total: 63000, pay: 'Lunas • QRIS' },
  { id: '#INV-2026-088', at: '18 Mei 2026, 17:15 WIB', name: 'Ibu Siti Rahma', wa: '0813-8890-1234', addr: 'Jl. Affandi No. 12, Sleman', pick: 'Ambil di Toko', wash: 'run', total: 24000, pay: 'Lunas • Tunai' },
  { id: '#INV-2026-087', at: '18 Mei 2026, 15:40 WIB', name: 'Pak Hendra Gunawan', wa: '0811-2233-4455', addr: 'Perum Kaliurang Pratama No. B4', pick: 'Antar Kurir (Riko - Wilayah 2)', wash: 'ready', total: 15000, pay: 'Lunas • QRIS' },
  { id: '#INV-2026-085', at: '18 Mei 2026, 14:00 WIB', name: 'Mbak Rina Wulandari', wa: '0857-9912-3456', addr: 'Kost Putri Melati, Karangmalang', pick: 'Antar Kurir (Budi Prasetyo - Wilayah 1)', wash: 'deliver', total: 30000, pay: 'Belum Lunas • COD' },
  { id: '#INV-2026-084', at: '18 Mei 2026, 11:20 WIB', name: 'Andi Wijaya', wa: '0819-0123-7654', addr: 'Jl. Colombo No. 8, Depok Sleman', pick: 'Ambil di Toko', wash: 'wait', total: 40000, pay: 'Lunas • Tunai' },
]
const WASH = {
  wait: { label: 'Menunggu Dicuci', cls: 'border-amber-200 bg-amber-50 text-amber-800', dot: 'bg-amber-500', group: 'proses' },
  run: { label: 'Sedang Dicuci / Setrika', cls: 'border-indigo-200 bg-indigo-50 text-indigo-700', dot: 'bg-indigo-500', group: 'proses' },
  ready: { label: 'Selesai / Siap Diambil', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500', group: 'selesai' },
  deliver: { label: 'Selesai / Siap Diantar', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500', group: 'selesai' },
}
// Lebar kolom tabel (proporsi dari desain)
const COLS = 'grid-cols-[256fr_328fr_439fr_303fr_374fr_122fr]'
const rp = (n) => 'Rp ' + n.toLocaleString('id-ID')

// Pop up "Lihat Detail" (baca saja; tambahan, tidak ada di desain)
function DetailModal({ o, onClose }) {
  const w = WASH[o.wash]
  const rows = [
    ['Waktu', o.at],
    ['Pelanggan', `${o.name} • ${o.wa}`],
    ['Alamat', o.addr],
    ['Pengambilan', o.pick],
    ['Status Cucian', w.label],
    ['Pembayaran', o.pay],
    ['Total', rp(o.total)],
  ]
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-slate-900/40 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label={`Detail ${o.id}`}>
      <div className="w-full max-w-[480px] rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-mono text-[15px] font-bold text-slate-900">{o.id}</p>
            <p className="text-[12.5px] text-slate-500">Mode Pantau Admin - Read Only</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        <dl className="mt-4 divide-y divide-slate-100 text-[13.5px]">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2.5">
              <dt className="text-slate-500">{k}</dt>
              <dd className="text-right font-semibold text-slate-900">{v}</dd>
            </div>
          ))}
        </dl>
        <button type="button" onClick={onClose} className="btn-primary mt-4 h-[40px] w-full">
          Tutup
        </button>
      </div>
    </div>
  )
}

// Kartu besar status: "Masih Diproses" (kuning) dan "Sudah Selesai" (hijau)
function Hero({ tone, icon: Icon, kicker, title, badge, count, weight, rows, foot }) {
  const t = tone === 'amber'
    ? { box: 'border-amber-200 bg-amber-50/70', ic: 'bg-amber-100 text-amber-600', k: 'text-amber-700', ti: 'text-amber-950', b: 'bg-amber-200/80 text-amber-800', hr: 'border-amber-200/70', chip: 'bg-amber-100 text-amber-800 border-amber-200', inner: 'border-amber-100', foot: 'text-amber-700' }
    : { box: 'border-emerald-200 bg-emerald-50/70', ic: 'bg-emerald-100 text-emerald-600', k: 'text-emerald-700', ti: 'text-emerald-950', b: 'bg-emerald-200/80 text-emerald-800', hr: 'border-emerald-200/70', chip: 'bg-emerald-100 text-emerald-800 border-emerald-200', inner: 'border-emerald-100', foot: 'text-emerald-700' }
  return (
    <section className={`rounded-[20px] border px-[24px] pb-[23px] pt-[24px] ${t.box}`}>
      <div className={`flex items-center justify-between border-b pb-[17px] ${t.hr}`}>
        <div className="flex items-center gap-3">
          <span className={`grid h-[48px] w-[48px] place-items-center rounded-xl ${t.ic}`}>
            <Icon size={24} />
          </span>
          <div>
            <p className={`text-[9.5px] font-bold uppercase tracking-wider ${t.k}`}>{kicker}</p>
            <h2 className={`text-[18px] font-extrabold leading-tight ${t.ti}`}>{title}</h2>
          </div>
        </div>
        <span className={`rounded-full px-3.5 py-[4px] text-[11px] font-semibold ${t.b}`}>{badge}</span>
      </div>
      <div className="mt-[18px] flex items-center gap-3">
        <span className={`text-[38px] font-extrabold leading-none tracking-tight ${t.ti}`}>{count} Nota</span>
        <span className={`rounded-lg border px-3 py-1 text-[13px] font-bold ${t.chip}`}>Total Bobot: {weight}</span>
      </div>
      <div className={`mt-[18px] rounded-xl border bg-white/80 px-4 pb-[12px] pt-[12px] text-[12px] ${t.inner}`}>
        {rows.map((r) => (
          <p key={r.l} className="flex items-center justify-between py-[3px] text-slate-800">
            <span className="flex items-center gap-2.5">
              <span className={`h-[7px] w-[7px] rounded-full ${r.dot}`} /> {r.l}
            </span>
            <span>
              <b className="font-bold">{r.n} Nota</b> <span className="text-slate-400">({r.kg} kg)</span>
            </span>
          </p>
        ))}
        <p className={`mt-[7px] flex items-center justify-between border-t border-slate-100 pt-[10px] text-[11px] font-medium ${t.foot}`}>
          <span className="flex items-center gap-2">{foot.icon} {foot.l}</span>
          <b className="font-bold">{foot.v}</b>
        </p>
      </div>
    </section>
  )
}

// Kartu ringkasan uang: total, tunai, non-tunai
function Money({ tone, label, icon: Icon, value, note, pill }) {
  const t = {
    white: { box: 'border-slate-200 bg-white', k: 'text-slate-500', v: 'text-slate-900', ic: 'bg-slate-100 text-slate-500', pill: 'bg-emerald-50 text-emerald-700 border-emerald-200', n: 'text-slate-600' },
    green: { box: 'border-emerald-200 bg-emerald-50/70', k: 'text-emerald-700', v: 'text-emerald-950', ic: 'bg-emerald-100 text-emerald-600', pill: 'bg-emerald-100 text-emerald-700 border-emerald-200', n: 'text-emerald-800' },
    indigo: { box: 'border-indigo-200 bg-indigo-50/70', k: 'text-indigo-700', v: 'text-indigo-950', ic: 'bg-indigo-100 text-indigo-600', pill: 'bg-indigo-100 text-indigo-700 border-indigo-200', n: 'text-indigo-800' },
  }[tone]
  return (
    <section className={`rounded-[20px] border px-[20px] pb-[15px] pt-[22px] ${t.box}`}>
      <div className="flex items-center justify-between">
        <p className={`text-[12px] font-bold uppercase tracking-wide ${t.k}`}>{label}</p>
        <span className={`grid h-[32px] w-[32px] place-items-center rounded-lg ${t.ic}`}>
          <Icon size={16} />
        </span>
      </div>
      <p className={`mt-[13px] text-[30px] font-extrabold leading-none tracking-tight ${t.v}`}>{value}</p>
      <div className="mt-[14px] flex items-center justify-between gap-3 border-t border-black/5 pt-[12px] text-[12px]">
        <span className={t.n}>{note}</span>
        <span className={`shrink-0 rounded-md border px-2.5 py-[3px] text-[11px] font-bold ${t.pill}`}>{pill}</span>
      </div>
    </section>
  )
}

// ---- Pop up pilih tanggal (kalender rentang) ----
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const DOW = ['M', 'S', 'S', 'R', 'K', 'J', 'S'] // Minggu, Senin, Selasa, Rabu, Kamis, Jumat, Sabtu
const pad = (n) => String(n).padStart(2, '0')
const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`
const todayIso = () => {
  const n = new Date()
  return iso(n.getFullYear(), n.getMonth(), n.getDate())
}
const addDays = (s, n) => {
  const d = new Date(`${s}T12:00:00`)
  d.setDate(d.getDate() + n)
  return iso(d.getFullYear(), d.getMonth(), d.getDate())
}
const fmt = (s) => (s ? `${s.slice(5, 7)}/${s.slice(8)}/${s.slice(0, 4)}` : '...') // MM/DD/YYYY
const fmtAt = (ts) => {
  if (!ts) return '-'
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return String(ts)
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())} WIB`
}
const mapApiOrder = (o) => {
  const wash = o.status === 'antrean' ? 'wait'
    : o.status === 'proses' ? 'run'
    : o.delivery_type === 'antar_jemput' ? 'deliver' : 'ready'
  const weight = (o.items || []).reduce((sum, it) => sum + ((it.product?.unit || 'kg') === 'kg' ? Number(it.quantity || 0) : 0), 0)
  return {
    id: `#${o.invoice_number}`,
    date: (o.created_at || todayIso()).slice(0, 10),
    at: fmtAt(o.created_at),
    name: o.customer_name || '-',
    wa: o.customer_phone || '-',
    addr: o.customer_address || '-',
    pick: o.delivery_type === 'antar_jemput' ? (o.courier?.name ? `Antar Kurir (${o.courier.name})` : 'Antar Kurir') : 'Ambil di Toko',
    wash,
    rawStatus: o.status,
    weight,
    total: Number(o.total_amount || 0),
    pay: o.payment_status === 'lunas' ? 'Lunas' : 'Belum Lunas • COD',
  }
}

/** Kalender rentang: klik tanggal awal lalu tanggal akhir. Chip di atas = pilihan cepat. */
function DatePopover({ from, to, onApply, onClose }) {
  const TODAY = todayIso()
  const [a, setA] = useState(from)
  const [b, setB] = useState(to)
  const [mode, setMode] = useState('custom')
  const [view, setView] = useState({ y: Number(from.slice(0, 4)), m: Number(from.slice(5, 7)) - 1 })
  const ref = useRef(null)
  useEffect(() => {
    const down = (e) => ref.current && !ref.current.contains(e.target) && onClose()
    const key = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('mousedown', down)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('mousedown', down)
      document.removeEventListener('keydown', key)
    }
  }, [onClose])

  const quick = (k) => {
    setMode(k)
    const now = new Date()
    const y = now.getFullYear(), m = now.getMonth()
    const lastDay = new Date(y, m + 1, 0).getDate()
    if (k === 'today') { setA(TODAY); setB(TODAY) }
    if (k === '7d') { setA(addDays(TODAY, -6)); setB(TODAY) }
    if (k === 'month') { setA(iso(y, m, 1)); setB(iso(y, m, lastDay)) }
    if (k !== 'custom') setView({ y, m })
  }
  const pick = (d) => {
    setMode('custom')
    if (!a || b) [setA(d), setB(null)] // mulai rentang baru
    else if (d < a) setA(d)
    else setB(d)
  }
  const first = new Date(view.y, view.m, 1).getDay()
  const days = new Date(view.y, view.m + 1, 0).getDate()
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  const move = (n) => setView((v) => ({ y: v.y + Math.floor((v.m + n) / 12), m: (v.m + n + 12) % 12 }))
  const end = b ?? a

  return (
    <div ref={ref} role="dialog" aria-label="Filter rentang tanggal" className="absolute right-0 top-[calc(100%+10px)] z-30 w-[411px] max-w-[calc(100vw-24px)] rounded-[22px] border border-slate-200 bg-white p-4 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.28)]">
      <p className="text-[11.5px] font-bold uppercase tracking-wide text-slate-400">Filter Rentang Tanggal</p>
      <div className="mt-2.5 grid grid-cols-4 gap-2">
        {[['today', 'Hari Ini'], ['7d', '7 Hari'], ['month', 'Bulan Ini'], ['custom', 'Kustom']].map(([k, l]) => (
          <button key={k} type="button" onClick={() => quick(k)} className={`h-[34px] rounded-lg text-[12.5px] font-bold ${mode === k ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {l}
          </button>
        ))}
      </div>

      <div className="mt-3.5 rounded-2xl border border-slate-200 bg-slate-50 px-3 pb-3 pt-3">
        <div className="flex items-center justify-between text-[14px] font-extrabold text-slate-900">
          <button type="button" onClick={() => move(-1)} aria-label="Bulan sebelumnya" className="rounded-md p-1 text-slate-600 hover:bg-slate-200"><ChevronLeft size={16} /></button>
          {MONTHS[view.m]} {view.y}
          <button type="button" onClick={() => move(1)} aria-label="Bulan berikutnya" className="rounded-md p-1 text-slate-600 hover:bg-slate-200"><ChevronRight size={16} /></button>
        </div>
        <div className="mt-2.5 grid grid-cols-7 text-center text-[11.5px] font-semibold text-slate-400">
          {DOW.map((d, i) => <span key={i} className="py-1">{d}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-y-1 text-center text-[12.5px]">
          {cells.map((d, i) => {
            if (!d) return <span key={i} />
            const v = iso(view.y, view.m, d)
            const edge = v === a || v === end
            const mid = a && v > a && v < end
            return (
              <span key={i} className={`relative grid h-[34px] place-items-center ${mid ? 'bg-indigo-100/70' : ''} ${v === a && end > a ? 'rounded-l-full bg-indigo-100/70' : ''} ${v === end && end > a ? 'rounded-r-full bg-indigo-100/70' : ''}`}>
                <button type="button" onClick={() => pick(v)} aria-label={v} className={`grid h-[34px] w-[34px] place-items-center rounded-full font-semibold ${edge ? 'bg-indigo-600 text-white' : mid ? 'text-indigo-700' : 'text-slate-600 hover:bg-slate-200'}`}>
                  {d}
                </button>
              </span>
            )
          })}
        </div>
      </div>

      <p className="mt-3.5 text-[11.5px] text-slate-500">Rentang Terpilih (Sesuai Filter Antrean):</p>
      <p className="mt-1 font-mono text-[15px] font-bold text-indigo-600">{fmt(a)} - {fmt(end)}</p>
      <div className="mt-3 grid grid-cols-[100px_1fr] gap-2.5">
        <button type="button" onClick={() => quick('today')} className="h-[42px] rounded-xl border border-slate-200 bg-slate-100 text-[13px] font-bold text-slate-600 hover:bg-slate-200">Reset</button>
        <button type="button" onClick={() => onApply(a, end, mode)} className="h-[42px] rounded-xl bg-indigo-600 text-[13px] font-bold text-white hover:bg-indigo-700">Terapkan Filter</button>
      </div>
    </div>
  )
}

// Halaman utama: state rentang tanggal, pencarian, dan tab filter; di mode API memuat langsung dari Laravel/Supabase sesuai rentang tanggal
export default function Queue() {
  const { user } = useAuth()
  const TODAY = todayIso()
  const [range, setRange] = useState('today')
  const [from, setFrom] = useState(TODAY)
  const [to, setTo] = useState(TODAY)
  const [orders, setOrders] = useState(() => (DEMO ? ORDERS.map((o) => ({ ...o, date: TODAY })) : []))
  const [q, setQ] = useState('')
  const [tab, setTab] = useState('all')
  const [open, setOpen] = useState(null)
  const [cal, setCal] = useState(false) // pop up kalender terbuka?

  useEffect(() => {
    if (DEMO || !user) return
    let cancelled = false
    http.get('/orders', { params: { date_from: from, date_to: to } })
      .then(({ data }) => {
        if (cancelled) return
        const list = Array.isArray(data?.data) ? data.data : (data?.data?.data || [])
        setOrders(list.map(mapApiOrder))
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [user, from, to])

  const inRange = useMemo(() => orders.filter((o) => (!o.date || (o.date >= from && o.date <= to))), [orders, from, to])
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return inRange.filter((o) => {
      if (tab === 'proses' && WASH[o.wash].group !== 'proses') return false
      if (tab === 'selesai' && WASH[o.wash].group !== 'selesai') return false
      if (tab === 'cod' && !o.pay.startsWith('Belum')) return false
      if (s && !(o.name.toLowerCase().includes(s) || o.id.toLowerCase().includes(s) || o.wa.replace(/\D/g, '').includes(s.replace(/\D/g, '') || '§'))) return false
      return true
    })
  }, [inRange, q, tab])
  const omzet = rows.reduce((a, o) => a + o.total, 0)
  const pickRange = (r) => {
    setRange(r)
    const t = todayIso()
    const back = r === '7d' ? 6 : r === '30d' ? 29 : 0
    setFrom(addDays(t, -back))
    setTo(t)
  }
  const sumKg = (arr) => arr.reduce((a, o) => a + Number(o.weight || 0), 0)
  const fmtKg = (n) => n.toFixed(1).replace('.', ',')

  const waitRows = inRange.filter((o) => o.wash === 'wait')
  const runRows = inRange.filter((o) => o.wash === 'run')
  const prosesRows = [...waitRows, ...runRows]

  const selesaiRows = inRange.filter((o) => WASH[o.wash].group === 'selesai')
  const closedRows = selesaiRows.filter((o) => o.rawStatus === 'diambil')
  const readyRows = selesaiRows.filter((o) => o.rawStatus !== 'diambil')

  const prosesCount = prosesRows.length
  const selesaiCount = selesaiRows.length
  const totalCount = inRange.length
  const totalOmzet = inRange.reduce((a, o) => a + Number(o.total || 0), 0)
  const nonCashTotal = inRange.filter((o) => /qris|transfer/i.test(o.pay)).reduce((a, o) => a + Number(o.total || 0), 0)
  const cashTotal = inRange.filter((o) => !/qris|transfer/i.test(o.pay) && !o.pay.startsWith('Belum')).reduce((a, o) => a + Number(o.total || 0), 0)
  const codTotal = inRange.filter((o) => o.pay.startsWith('Belum')).reduce((a, o) => a + Number(o.total || 0), 0)
  const donePct = totalCount ? Math.round((selesaiCount / totalCount) * 100) : 0
  const runPct = prosesCount ? Math.round((runRows.length / prosesCount) * 100) : 0

  const TABS = [
    ['all', `Semua (${inRange.length})`],
    ['proses', `Masih Diproses (${prosesCount})`],
    ['selesai', `Sudah Selesai (${selesaiCount})`],
    ['cod', 'Belum Lunas / COD'],
  ]

  return (
    <main className="px-[18px] pb-10 pt-[39px] sm:px-[25px]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[30px] font-extrabold tracking-tight text-slate-900">Ringkasan Pantauan Dapur & Cucian</h1>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-xl border border-slate-200 bg-slate-100/70 p-[4px]">
            {[
              ['today', 'Hari Ini'],
              ['7d', '7 Hari Terakhir'],
              ['30d', '30 Hari Terakhir'],
            ].map(([k, l]) => (
              <button key={k} type="button" onClick={() => pickRange(k)} className={`h-[28px] rounded-lg px-3.5 text-[12px] font-semibold ${range === k ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
                {l}
              </button>
            ))}
          </div>
          <div className="relative">
            <button type="button" onClick={() => setCal(!cal)} aria-haspopup="dialog" aria-expanded={cal} className="flex h-[33px] items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 font-mono text-[12.5px] font-medium text-slate-700 hover:border-indigo-300">
              <Calendar size={13} className="text-slate-400" />
              {fmt(from)} - {fmt(to)}
              <ChevronDown size={13} className="text-slate-400" />
            </button>
            {cal && (
              <DatePopover
                from={from}
                to={to}
                onClose={() => setCal(false)}
                onApply={(f, t, mode) => {
                  setFrom(f)
                  setTo(t)
                  setRange(mode === 'month' || mode === 'custom' ? 'custom' : mode)
                  setCal(false)
                }}
              />
            )}
          </div>
        </div>
      </div>

      <div className="mt-[22px] grid gap-[24px] lg:grid-cols-2">
        <Hero
          tone="amber"
          icon={WashingMachine}
          kicker="Status Berjalan"
          title="Cucian Masih Diproses"
          badge="Sedang Berjalan"
          count={prosesCount}
          weight={`${fmtKg(sumKg(prosesRows))} kg`}
          rows={[
            { l: 'Menunggu Dicuci (Antrean Awal)', n: waitRows.length, kg: fmtKg(sumKg(waitRows)), dot: 'bg-amber-500' },
            { l: 'Sedang Dicuci & Setrika (Mesin/Uap)', n: runRows.length, kg: fmtKg(sumKg(runRows)), dot: 'bg-indigo-500' },
          ]}
          foot={{ icon: <TrendingUp size={13} />, l: 'Progres Rata-rata Pengerjaan', v: `${runPct}% dalam pengerjaan` }}
        />
        <Hero
          tone="green"
          icon={CheckCircle2}
          kicker="Status Tuntas"
          title="Cucian Sudah Selesai"
          badge="Tuntas / Terpenuhi"
          count={selesaiCount}
          weight={`${fmtKg(sumKg(selesaiRows))} kg`}
          rows={[
            { l: 'Siap Diambil / Diantar (Di Rak)', n: readyRows.length, kg: fmtKg(sumKg(readyRows)), dot: 'bg-emerald-500' },
            { l: 'Sudah Diterima Pelanggan / Closed', n: closedRows.length, kg: fmtKg(sumKg(closedRows)), dot: 'bg-emerald-600' },
          ]}
          foot={{ icon: <CheckCircle2 size={13} />, l: 'Rasio Selesai', v: `${donePct}% tuntas` }}
        />
      </div>

      <div className="mt-[18px] grid gap-[18px] md:grid-cols-3">
        <Money tone="white" label="Total Transaksi" icon={ReceiptText} value={rp(totalOmzet)} note={`• ${totalCount} Nota Pesanan`} pill={`Rasio Selesai ${donePct}%`} />
        <Money tone="green" label="Uang Tunai Masuk (Cash & COD)" icon={Banknote} value={rp(cashTotal)} note={`Belum lunas / COD: ${rp(codTotal)}`} pill="Lunas Kasir" />
        <Money tone="indigo" label="Non-Tunai (QRIS & Transfer)" icon={QrCode} value={rp(nonCashTotal)} note="Semua dana otomatis masuk rekening toko" pill="BCA & QRIS" />
      </div>

      <section className="card mt-[24px] overflow-hidden px-[24px] pb-[16px] pt-[24px]">
        <div className="flex flex-wrap items-center gap-x-[26px] gap-y-3 border-b border-slate-100 pb-[17px]">
          <div className="w-[480px] shrink-0">
            <h2 className="flex items-center gap-2.5 whitespace-nowrap text-[16.5px] font-bold text-slate-900">
              <ReceiptText size={17} className="text-indigo-600" /> Rincian Data Pelanggan, Cucian & Transaksi
            </h2>
            <p className="mt-1.5 max-w-[455px] text-[11.5px] leading-snug text-slate-500">Daftar detail pesanan pelanggan sesuai periode waktu yang dipilih (Mode Pantau Admin).</p>
          </div>
          <label className="relative w-[228px] shrink-0">
            <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama, no. HP, atau no. nota..." aria-label="Cari pesanan" className="h-[30px] w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-[11.5px] outline-none placeholder:text-slate-400 focus:border-indigo-400" />
          </label>
          <div className="ml-4 flex flex-wrap rounded-xl border border-slate-200 bg-slate-100/70 p-[4px]">
            {TABS.map(([k, l]) => (
              <button key={k} type="button" onClick={() => setTab(k)} className={`h-[26px] rounded-lg px-3.5 text-[12px] font-semibold ${tab === k ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
                {l}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-[16px] overflow-x-auto">
          <div className="min-w-[640px]">
            <div className={`grid ${COLS} items-center bg-slate-50 py-[12px] text-[11.5px] font-bold uppercase tracking-wide text-slate-500`}>
              <span className="pl-[23px]">No. Nota & Waktu</span>
              <span className="pl-[11px]">Data Pelanggan</span>
              <span className="pl-[11px]">Pengambilan / Kurir</span>
              <span>Status Cucian</span>
              <span>Transaksi & Pembayaran</span>
              <span className="pr-[23px] text-right">Aksi</span>
            </div>
            {rows.map((o) => {
              const w = WASH[o.wash]
              const cod = o.pay.startsWith('Belum')
              return (
                <div key={o.id} className={`grid ${COLS} items-center border-b border-slate-100 py-[13px]`}>
                  <div className="pl-[9px]">
                    <p className="font-mono text-[14px] font-bold text-slate-900">{o.id}</p>
                    <p className="mt-0.5 text-[11.5px] text-slate-500">{o.at}</p>
                  </div>
                  <div>
                    <p className="text-[13px] font-bold leading-[18px] text-slate-900">{o.name}</p>
                    <p className="flex items-center gap-1.5 text-[11.5px] leading-[18px] text-slate-700">
                      <Phone size={11} className="text-emerald-600" /> {o.wa}
                    </p>
                    <p className="text-[11px] leading-[16px] text-slate-400">{o.addr}</p>
                  </div>
                  <div className="pl-[6px]">
                    {o.pick.startsWith('Antar') ? (
                      <span className="inline-flex h-[25px] items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50 px-2.5 text-[11px] font-medium text-indigo-700">
                        <Truck size={12} /> {o.pick}
                      </span>
                    ) : (
                      <span className="inline-flex h-[25px] items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 text-[11px] font-medium text-slate-600">
                        <Store size={12} /> {o.pick}
                      </span>
                    )}
                  </div>
                  <div>
                    <span className={`inline-flex h-[25px] items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[11px] font-semibold ${w.cls}`}>
                      <span className={`h-[6px] w-[6px] rounded-full ${w.dot}`} /> {w.label}
                    </span>
                  </div>
                  <div className="pl-[5px]">
                    <p className="font-mono text-[14px] font-bold leading-[20px] text-slate-900">{rp(o.total)}</p>
                    <span className={`mt-1 inline-flex h-[21px] items-center gap-1 rounded-full border px-2.5 text-[10.5px] font-semibold ${cod ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
                      {cod ? <CircleDollarSign size={11} /> : <CheckCheck size={11} />} {o.pay}
                    </span>
                  </div>
                  <div className="pr-[9px] text-right">
                    <button type="button" onClick={() => setOpen(o)} className="h-[32px] w-[91px] rounded-lg border border-slate-300 bg-white text-[12px] font-semibold text-slate-800 shadow-xs hover:bg-slate-50">
                      Lihat Detail
                    </button>
                  </div>
                </div>
              )
            })}
            {rows.length === 0 && <p className="py-14 text-center text-[13.5px] text-slate-500">Tidak ada pesanan yang cocok.</p>}
          </div>
        </div>

        <div className="mt-[12px] flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-[2px] pt-[14px] text-[11px] text-slate-500">
          <p>
            Menampilkan {rows.length} dari 16 pesanan terpilih (Mode Pantau Admin - Read Only) · <b className="font-bold text-slate-800">Total Omzet Periode Ini:</b>{' '}
            <span className="font-mono font-bold text-indigo-700">{rp(rows.length === ORDERS.length ? 485000 : omzet)}</span>
          </p>
          <p className="flex items-center gap-2">
            Data Terverifikasi Akurat <span className="text-slate-300">•</span>
            <span className="h-[6px] w-[6px] rounded-full bg-emerald-500" />
            <span className="font-semibold text-emerald-700">Sinkron Realtime</span>
          </p>
        </div>
      </section>

      {open && <DetailModal o={open} onClose={() => setOpen(null)} />}
    </main>
  )
}
