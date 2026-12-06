import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { rp, discountState } from '../utils/money'

export const discValue = d => !d.value ? '' : d.type === 'pct' ? `-${d.value}%` : `-${rp(d.value)}`

// Dropdown diskon: tiap pilihan = judul + penjelasan ringkas + nilai potongan di kanan.
// Pilihan yang syarat min. transaksinya belum terpenuhi dinonaktifkan.
export default function DiscountSelect({ value, onChange, discounts, subtotal }) {
  const [open, setOpen] = useState(false), box = useRef()
  useEffect(() => {
    if (!open) return
    const down = e => { if (!box.current?.contains(e.target)) setOpen(false) }
    const key = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key) }
  }, [open])
  const cur = discounts.find(d => d.id === value) || discounts[0]
  return <div ref={box} className="relative">
    <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(o => !o)}
      className="inp flex items-center justify-between text-left">
      <span>{cur.name}</span>
      <ChevronDown size={16} className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}/>
    </button>
    {open && <ul role="listbox" className="absolute z-30 mt-1 w-full max-h-80 overflow-auto rounded-xl border border-slate-200 bg-white shadow-lg p-1.5">
      {discounts.map(d => {
        const st = discountState(d, subtotal), sel = d.id === cur.id
        return <li key={d.id} role="option" aria-selected={sel} aria-disabled={!st.ok}>
          <button type="button" disabled={!st.ok} onClick={() => { onChange(d.id); setOpen(false) }}
            className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left ${sel ? 'bg-indigo-50' : 'hover:bg-slate-50'} disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent`}>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-800">{d.name}</span>
              <span className="block text-xs text-slate-500">{d.desc}</span>
              {!st.ok && <span className="block text-xs text-red-500">Belum memenuhi syarat: {st.reason}</span>}
            </span>
            {d.value > 0 && <span className="shrink-0 text-xs font-bold text-emerald-600">{discValue(d)}</span>}
          </button>
        </li>
      })}
    </ul>}
  </div>
}
