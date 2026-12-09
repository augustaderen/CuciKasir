// Utilitas pembatasan percobaan login (Rate Limiting).
import { useCallback, useEffect, useState } from 'react'

export const MAX_LOGIN_ATTEMPTS = 2
export const LOCK_SECONDS = 10 // waktu lock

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
