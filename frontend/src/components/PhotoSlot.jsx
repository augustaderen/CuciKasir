import { useRef, useState } from 'react'
import { UploadCloud, RefreshCw, Trash2 } from 'lucide-react'
import { validateImage, compressImage } from '../utils/image'
import { validateProofImage } from '../utils/proof'

// Satu kotak unggah foto. value = data URL foto (atau null). onChange(dataUrl | null).
export default function PhotoSlot({ step, tag, required, hint, icon: Icon = UploadCloud, value, onChange }) {
  const input = useRef(), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const pick = async e => {
  const file = e.target.files?.[0]
  e.target.value = ''

  if (!file) return

  setErr('')
  setBusy(true)

  try {
    // FILE UPLOAD SECURITY - SKD
    // Validasi file sebelum diproses
    validateProofImage(file)

    // Validasi tambahan bawaan aplikasi
    const bad = validateImage(file)

    if (bad) {
      throw new Error(bad)
    }

    // Kompres gambar setelah lolos validasi
    const image = await compressImage(file)

    onChange(image)

  } catch (error) {
    onChange(null)
    setErr(error.message || 'File foto tidak valid.')

  } finally {
    setBusy(false)
  }
}
  return <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
    <div className="mb-2 flex items-center justify-between">
      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600">{step}. {tag}</span>
      {required && <span className="text-[11px] font-bold text-red-500">Wajib</span>}
    </div>
    {value ? <div className="relative">
      <img src={value} alt={tag} className="h-40 w-full rounded-lg object-cover"/>
      <div className="absolute right-2 top-2 flex gap-1">
        <button type="button" aria-label="Ganti foto" title="Ganti foto" onClick={() => input.current.click()} className="grid h-8 w-8 place-items-center rounded-lg bg-white/90 text-slate-600 shadow hover:bg-white"><RefreshCw size={14}/></button>
        <button type="button" aria-label="Hapus foto" title="Hapus foto" onClick={() => onChange(null)} className="grid h-8 w-8 place-items-center rounded-lg bg-white/90 text-red-500 shadow hover:bg-white"><Trash2 size={14}/></button>
      </div></div>
    : <button type="button" onClick={() => input.current.click()} disabled={busy}
        className="grid h-40 w-full place-items-center rounded-lg border-2 border-dashed border-slate-300 bg-white px-3 text-center hover:border-indigo-400 disabled:opacity-60">
        <span className="flex flex-col items-center gap-1.5">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-500"><Icon size={18}/></span>
          <b className="text-xs text-slate-700">{busy ? 'Memproses foto…' : 'Klik untuk upload foto'}</b>
          <span className="text-[10px] text-slate-400">{hint}</span>
        </span></button>}
    <input ref={input} type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" className="hidden" disabled={busy} onChange={pick} />
    {err && ( <div role="alert" className="mt-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700" >
      <b>Upload ditolak!</b>
      <p className="mt-1">{err}</p></div>
    )}
  </div>
}
