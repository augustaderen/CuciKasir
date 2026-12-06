import { X } from 'lucide-react'
// subtitle: teks kecil di bawah judul · xl: modal lebar · persistent: klik latar TIDAK menutup (untuk form yang berisi unggahan foto)
export default function Modal({ title, subtitle, onClose, children, wide, xl, persistent }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={persistent ? undefined : onClose}>
    <div className={`bg-white rounded-2xl shadow-xl w-full max-h-[90vh] overflow-auto p-5 ${xl ? 'max-w-2xl' : wide ? 'max-w-xl' : 'max-w-md'}`} onClick={e=>e.stopPropagation()}>
      <div className="flex items-start justify-between mb-3">
        <div><h3 className="font-bold text-slate-800">{title}</h3>{subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}</div>
        {onClose && <button onClick={onClose} aria-label="Tutup"><X size={18}/></button>}
      </div>
      {children}
    </div></div>
}
