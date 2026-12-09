import { useEffect, useRef } from 'react'

// Default 15 menit = 15 * 60 * 1000 ms
export default function useIdleTimeout(onTimeout, timeoutMs = 15 * 60 * 1000, enabled = true) {
  const timerRef = useRef(null)
  const callbackRef = useRef(onTimeout)
  callbackRef.current = onTimeout

  useEffect(() => {
    if (!enabled) return

    const resetTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        callbackRef.current()
      }, timeoutMs)
    }

    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart']
    events.forEach((ev) => window.addEventListener(ev, resetTimer))
    resetTimer()

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      events.forEach((ev) => window.removeEventListener(ev, resetTimer))
    }
  }, [timeoutMs, enabled])
}