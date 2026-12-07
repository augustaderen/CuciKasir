import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { rp } from '../utils/money'

// Dropdown kecepatan layanan: tiap pilihan = judul + keterangan biaya.
// Pilihan yang sedang dipilih disorot warna indigo.
export default function SpeedSelect({ value, onChange, speeds }) {
  const [open, setOpen] = useState(false), box = useRef()
  useEffect(() => {
    if (!open) return
    const down = e => { if (!box.current?.contains(e.target)) setOpen(false) }
    const key = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key) }
  }, [open])
  const cur = speeds.find(s => s.id === value)
  return <div ref={box} className="relative">
    <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(o => !o)}
      className="inp flex items-center justify-between text-left">
      <span className={cur ? '' : 'text-slate-400'}>{cur ? cur.name : 'Pilih Kecepatan Layanan...'}</span>
      <ChevronDown size={16} className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}/>
    </button>
    {open && <ul role="listbox" className="absolute z-30 mt-1 w-full max-h-80 overflow-auto rounded-xl border border-slate-200 bg-white shadow-lg">
      {speeds.map(s => {
        const sel = s.id === value
        return <li key={s.id} role="option" aria-selected={sel}>
          <button type="button" onClick={() => { onChange(s.id); setOpen(false) }}
            className={`w-full px-4 py-3 text-left ${sel ? 'bg-indigo-600 text-white' : 'hover:bg-indigo-50'}`}>
            <span className={`block text-xs font-bold ${sel ? 'text-white' : 'text-slate-800'}`}>{s.name}</span>
            <span className={`block text-[11px] ${sel ? 'text-indigo-200' : 'text-slate-500'}`}>{s.fee ? `${rp(s.fee)} / transaksi` : 'Tanpa Biaya Tambahan'}</span>
          </button>
        </li>
      })}
    </ul>}
  </div>
}
