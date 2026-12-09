// CAPTCHA bertema laundry: pengguna memilih semua ikon dari jenis yang diminta.
import { useCallback, useState } from 'react'
import { Shirt, WashingMachine, Droplets, Wind, Sparkles, Waves, RefreshCw, Check, ShieldCheck } from 'lucide-react'

const TYPES = [
  { key: 'shirt', label: 'KEMEJA', Icon: Shirt },
  { key: 'machine', label: 'MESIN CUCI', Icon: WashingMachine },
  { key: 'drop', label: 'TETES AIR', Icon: Droplets },
  { key: 'wind', label: 'ANGIN', Icon: Wind },
  { key: 'spark', label: 'BINTANG', Icon: Sparkles },
  { key: 'wave', label: 'OMBAK', Icon: Waves },
]
const rand = (n) => Math.floor(Math.random() * n)
const shuffle = (a) => [...a].sort(() => Math.random() - 0.5)

function make() {
  const target = TYPES[rand(TYPES.length)]
  const others = TYPES.filter((t) => t.key !== target.key)
  const hit = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 2 + rand(3)) // 2-4 ikon target
  const cells = Array.from({ length: 9 }, (_, i) => (hit.includes(i) ? target : others[rand(others.length)]))
  return { target, cells }
}

/** Hook: simpan soal, pilihan pengguna, dan pengecekan. check() mengembalikan '' bila benar, atau pesan error. */
export function useCaptcha() {
  const [ch, setCh] = useState(make)
  const [sel, setSel] = useState([])
  const reset = useCallback(() => { setCh(make()); setSel([]) }, [])
  const toggle = (i) => setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))
  const check = () => {
    if (!sel.length) return 'Selesaikan verifikasi ikon terlebih dulu.'
    const want = ch.cells.map((t, i) => (t.key === ch.target.key ? i : -1)).filter((i) => i >= 0)
    const ok = want.length === sel.length && want.every((i) => sel.includes(i))
    if (ok) return ''
    reset()
    return 'Verifikasi salah, coba lagi dengan soal baru.'
  }
  return { ch, sel, toggle, reset, check }
}

export default function Captcha({ c }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 text-[13px] text-slate-800">
          <ShieldCheck size={16} className="text-indigo-600" />
          Pilih <b>semua</b> ikon <b className="text-indigo-700">{c.ch.target.label}</b>
        </p>
        <button type="button" onClick={c.reset} aria-label="Soal baru" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200">
          <RefreshCw size={15} />
        </button>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {c.ch.cells.map((t, i) => {
          const on = c.sel.includes(i)
          return (
            <button
              key={i}
              type="button"
              onClick={() => c.toggle(i)}
              aria-pressed={on}
              aria-label={t.label}
              className={`relative grid h-14 place-items-center rounded-lg border-2 transition ${on ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-500 hover:border-indigo-300'}`}
            >
              <t.Icon size={24} />
              {on && <Check size={12} className="absolute right-1 top-1 rounded-full bg-indigo-600 p-px text-white" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
