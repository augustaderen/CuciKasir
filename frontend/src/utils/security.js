// Utilitas keamanan sesi & pembatasan percobaan login (Rate Limiting + Session Security).
import { useCallback, useEffect, useState } from 'react'

export const MAX_LOGIN_ATTEMPTS = 5
export const LOCK_SECONDS = 60 // 1 menit
export const IDLE_TIMEOUT_MS = 30 * 60 * 1000 // 30 menit tanpa aktivitas -> otomatis logout

const keyOf = (scope) => `ck_rate_limit_${scope}`

function readLimit(scope) {
  try {
    const raw = JSON.parse(localStorage.getItem(keyOf(scope)) || 'null')
    return raw && typeof raw === 'object' ? raw : { count: 0, lockedUntil: 0 }
  } catch {
    return { count: 0, lockedUntil: 0 }
  }
}

function writeLimit(scope, data) {
  try { localStorage.setItem(keyOf(scope), JSON.stringify(data)) } catch { /* abaikan */ }
}

/**
 * Rate limiter sisi frontend (dipasangkan dengan throttle:5,1 di backend):
 * - 5 kali gagal berturut-turut -> tombol login terkunci 60 detik (tetap terkunci walau refresh).
 * - Login berhasil -> hitungan gagal di-reset ke 0.
 */
export function useLoginRateLimit(scope) {
  const [state, setState] = useState(() => readLimit(scope))
  const [now, setNow] = useState(() => Date.now())

  const secondsLeft = state.lockedUntil > now ? Math.ceil((state.lockedUntil - now) / 1000) : 0
  const locked = secondsLeft > 0

  useEffect(() => {
    if (!locked) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [locked])

  const recordFailure = useCallback((forceLock = false) => {
    const cur = readLimit(scope)
    const nextCount = forceLock ? MAX_LOGIN_ATTEMPTS : (cur.count || 0) + 1
    const lockedUntil = nextCount >= MAX_LOGIN_ATTEMPTS ? Date.now() + LOCK_SECONDS * 1000 : 0
    const next = { count: lockedUntil ? 0 : nextCount, lockedUntil }
    writeLimit(scope, next)
    setState(next)
    setNow(Date.now())
    return { locked: lockedUntil > 0, attempts: nextCount }
  }, [scope])

  const resetAttempts = useCallback(() => {
    const clean = { count: 0, lockedUntil: 0 }
    writeLimit(scope, clean)
    setState(clean)
  }, [scope])

  return { locked, secondsLeft, recordFailure, resetAttempts }
}

/**
 * Session Security guard:
 * 1. Idle timeout otomatis (logout jika tidak ada aktivitas selama 30 menit).
 * 2. Anti tombol Back (bfcache): jika halaman dipulihkan dari cache browser setelah logout,
 *    cek sessionStorage dan paksa kosongkan state bila sesi sudah dihapus.
 */
export function useSessionGuard({ active, sessionKey, onExpire }) {
  // 1. Idle timeout
  useEffect(() => {
    if (!active) return
    let timer = setTimeout(onExpire, IDLE_TIMEOUT_MS)
    const reset = () => {
      clearTimeout(timer)
      timer = setTimeout(onExpire, IDLE_TIMEOUT_MS)
    }
    const events = ['mousedown', 'keydown', 'touchstart', 'scroll']
    events.forEach((ev) => window.addEventListener(ev, reset, { passive: true }))
    return () => {
      clearTimeout(timer)
      events.forEach((ev) => window.removeEventListener(ev, reset))
    }
  }, [active, onExpire])

  // 2. Anti tombol Back (bfcache / pageshow)
  useEffect(() => {
    const onPageShow = (e) => {
      if (!active) return
      const stillHasSession = Boolean(sessionStorage.getItem(sessionKey) || localStorage.getItem(sessionKey))
      if (e.persisted && !stillHasSession) onExpire()
    }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [active, sessionKey, onExpire])
}
