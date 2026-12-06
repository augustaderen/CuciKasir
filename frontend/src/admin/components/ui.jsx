// Komponen UI kecil yang dipakai di banyak halaman: Toast, Toggle, judul section, Modal (pop up), logo toko.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { CheckCircle2, ChevronDown } from 'lucide-react'
import Washer from './Washer.jsx'
import { useAdmin } from '../store.jsx'

const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null)
  const timer = useRef()
  const last = useRef({ m: '', t: 0 })
  const toast = useCallback((m) => {
    const now = Date.now()
    if (last.current.m === m && now - last.current.t < 600) return // cegah notif ganda (Enter lalu blur)
    last.current = { m, t: now }
    setMsg(m)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setMsg(null), 2600)
  }, [])
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
        {msg && (
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl bg-slate-900 px-4 py-3 text-[13.5px] font-semibold text-white shadow-xl">
            <CheckCircle2 size={17} className="text-emerald-400" />
            {msg}
          </div>
        )}
      </div>
    </ToastCtx.Provider>
  )
}

export function Toggle({ on, onChange, tone = 'indigo', label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-[21px] w-[40px] shrink-0 rounded-full transition-colors ${on ? (tone === 'green' ? 'bg-emerald-600' : 'bg-indigo-600') : 'bg-slate-300'}`}
    >
      <span className={`absolute top-[2px] h-[17px] w-[17px] rounded-full bg-white shadow-sm transition-all ${on ? 'left-[21px]' : 'left-[2px]'}`} />
    </button>
  )
}

/** Header of a numbered settings section (tab 1, 2, 4, 5 style). */
export function SecHead({ n, title, sub, children, mono = true, subClass = '' }) {
  return (
    <div className={`flex items-center gap-3 border-b border-slate-100 ${sub ? 'pb-[20px]' : 'pb-[13px]'}`}>
      <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md bg-indigo-600 text-[11px] font-bold text-white ${mono ? 'font-mono' : ''}`}>{n}</span>
      <div className="min-w-0 flex-1">
        <h2 className="text-[16px] font-bold leading-tight text-slate-900">{title}</h2>
        {sub && <p className={`mt-px text-[11px] leading-tight text-slate-500 ${subClass}`}>{sub}</p>}
      </div>
      {children}
    </div>
  )
}

export function Pill({ children, className = '' }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-semibold ${className}`}>{children}</span>
}

export function digits(v) {
  return String(v).replace(/\D/g, '')
}

/**
 * Pop up di tengah layar (sesuai revisi desain).
 * - Tidak menggelapkan latar (desain hanya memakai bayangan lembut), tapi klik di luar kartu / tombol Esc menutupnya.
 * - Kartu dibatasi tinggi layar supaya tetap bisa di-scroll di layar kecil.
 */
export function Modal({ open, onClose, children, width = 480, labelledBy, dim = false }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className={`fixed inset-0 z-40 grid place-items-center p-4 ${dim ? 'bg-slate-900/40' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        style={{ maxWidth: width }}
        className="max-h-[calc(100vh-32px)] w-full overflow-y-auto rounded-[26px] border border-slate-200/70 bg-white p-6 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.28)]"
      >
        {children}
      </div>
    </div>
  )
}

/** Label + kolom isian untuk form di dalam Modal. */
export function MField({ label, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-[6px] block text-[12px] font-bold text-slate-900">{label}</span>
      {children}
    </label>
  )
}
export const mInput = 'h-[41px] w-full rounded-xl border border-slate-200 bg-slate-50 px-[14px] text-[14px] text-slate-800 outline-none placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100'

/** Tombol Batal + tombol utama di bagian bawah Modal. */
export function ModalActions({ onCancel, children, cancelW = 106 }) {
  return (
    <div className="mt-6 flex gap-3">
      <button type="button" onClick={onCancel} style={{ width: cancelW }} className="h-[44px] shrink-0 rounded-xl border border-slate-200 bg-slate-100 text-[14px] font-semibold text-slate-600 hover:bg-slate-200">
        Batal
      </button>
      {children}
    </div>
  )
}
export const modalPrimary = 'inline-flex h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 text-[14px] font-semibold text-white hover:bg-indigo-700'

/** Logo toko: memakai logo hasil unggahan bila ada, kalau tidak ikon mesin cuci bawaan. */
export function ShopLogo({ size = 28, className = 'text-indigo-600' }) {
  const { shop } = useAdmin()
  return shop.logo ? <img src={shop.logo} alt="Logo toko" style={{ width: size, height: size }} className="rounded-md object-contain" /> : <Washer size={size} className={className} />
}

/** Isian estimasi: angka + pilihan satuan waktu (Jam/Hari). */
export function EstInput({ num, unit, onNum, onUnit }) {
  return (
    <span className="relative flex h-[42px] items-center rounded-xl border border-slate-200 bg-slate-50 focus-within:border-indigo-400 focus-within:bg-white">
      <input value={num} onChange={(e) => onNum(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="1" aria-label="Estimasi" className="h-full w-full rounded-xl bg-transparent px-[14px] text-[14px] outline-none placeholder:text-slate-400" />
      <select value={unit} onChange={(e) => onUnit(e.target.value)} aria-label="Satuan waktu" className="h-full shrink-0 appearance-none rounded-xl border-l border-slate-200 bg-transparent pl-4 pr-9 text-[13px] text-slate-700 outline-none">
        <option>Jam</option>
        <option>Hari</option>
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-3 text-slate-500" />
    </span>
  )
}
