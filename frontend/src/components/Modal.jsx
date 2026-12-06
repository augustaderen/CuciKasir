import { X } from 'lucide-react'
export default function Modal({ title, onClose, children, wide }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={onClose}>
    <div className={`bg-white rounded-2xl shadow-xl w-full max-h-[90vh] overflow-auto p-5 ${wide?'max-w-xl':'max-w-md'}`} onClick={e=>e.stopPropagation()}>
      <div className="flex items-center justify-between mb-3"><h3 className="font-bold text-slate-800">{title}</h3>{onClose && <button onClick={onClose} aria-label="Tutup"><X size={18}/></button>}</div>
      {children}
    </div></div>
}
