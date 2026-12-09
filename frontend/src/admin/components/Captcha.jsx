// Verifikasi bukan robot: tekan dan tahan tombol (gaya Microsoft).
import { useCallback, useEffect, useRef, useState } from 'react'
import { Accessibility, Check } from 'lucide-react'

const HOLD_MS = 1500

/** Hook: status tekan-tahan. check() mengembalikan '' bila lolos, atau pesan error. */
export function useCaptcha() {
  const [held, setHeld] = useState(false)
  const reset = useCallback(() => setHeld(false), [])
  const check = () => (held ? '' : 'Tekan dan tahan tombol verifikasi terlebih dulu.')
  return { held, setHeld, reset, check }
}

export default function Captcha({ c }) {
  const [p, setP] = useState(0)
  const timer = useRef(null)
  const stop = () => {
    clearInterval(timer.current)
    if (!c.held) setP(0)
  }
  const start = () => {
    if (c.held) return
    clearInterval(timer.current)
    const t0 = Date.now()
    timer.current = setInterval(() => {
      const v = Math.min(100, ((Date.now() - t0) / HOLD_MS) * 100)
      setP(v)
      if (v >= 100) {
        clearInterval(timer.current)
        c.setHeld(true)
      }
    }, 30)
  }
  useEffect(() => { if (!c.held) setP(0) }, [c.held])
  useEffect(() => () => clearInterval(timer.current), [])
  const done = c.held
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-[17px] font-bold text-slate-900">Buktikan Anda manusia</p>
      <p className="mt-1 text-[13px] text-slate-600">Tekan dan tahan tombol.</p>
      <div className="mt-3 flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-600 text-white" aria-hidden="true">
          <Accessibility size={22} />
        </span>
        <button
          type="button"
          onPointerDown={start}
          onPointerUp={stop}
          onPointerLeave={stop}
          onPointerCancel={stop}
          onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && !e.repeat && (e.preventDefault(), start())}
          onKeyUp={stop}
          onContextMenu={(e) => e.preventDefault()}
          aria-label="Tekan dan tahan untuk verifikasi"
          className={'relative h-12 flex-1 select-none touch-none overflow-hidden rounded-full border-2 text-[15px] font-semibold ' + (done ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-blue-600 bg-white text-blue-700')}
        >
          {!done && <span className="absolute inset-y-0 left-0 bg-blue-100" style={{ width: p + '%' }} />}
          <span className="relative flex items-center justify-center gap-2">
            {done ? <><Check size={17} /> Terverifikasi</> : 'Tekan dan tahan'}
          </span>
        </button>
      </div>
    </div>
  )
}
