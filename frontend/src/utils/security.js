// [Rate Limiting - Pusat Frontend] Utilitas pembatasan percobaan login.
// Dipakai oleh: `admin/pages/Login.jsx` (scope 'admin') & `components/LoginModal.jsx` (scope 'kasir').
// Berpasangan dengan middleware `throttle` di backend `routes/api.php`.
import { useCallback, useEffect, useState } from 'react'

export const MAX_LOGIN_ATTEMPTS = 2 // Batas maksimal gagal login (... kali) sebelum tombol dikunci
export const LOCK_SECONDS = 30 // Lama kunci sementara (... detik) setelah melewati batas gagal

// Key penyimpanan per role di localStorage agar kunci tetap aktif walau halaman di-refresh
const keyOf = (scope) => `ck_rate_limit_${scope}`

// Baca jumlah gagal & waktu buka kunci dari localStorage
function readLimit(scope) {
  try {
    const raw = JSON.parse(localStorage.getItem(keyOf(scope)) || 'null')
    return raw && typeof raw === 'object' ? raw : { count: 0, lockedUntil: 0 }
  } catch {
    return { count: 0, lockedUntil: 0 }
  }
}

// Simpan status percobaan gagal / waktu kunci ke localStorage
function writeLimit(scope, data) {
  try { localStorage.setItem(keyOf(scope), JSON.stringify(data)) } catch { /* abaikan */ }
}

/**
 * Hook Rate Limiting sisi frontend (dipasangkan dengan `throttle` di `routes/api.php`):
 * - Gagal berturut-turut sebanyak ... kali -> tombol login terkunci ... detik (tetap terkunci walau refresh).
 * - Login berhasil -> hitungan gagal di-reset kembali ke awal.
 */
export function useLoginRateLimit(scope) {
  const [state, setState] = useState(() => readLimit(scope))
  const [now, setNow] = useState(() => Date.now())

  // Hitung sisa detik kunci & status apakah form sedang diblokir
  const secondsLeft = state.lockedUntil > now ? Math.ceil((state.lockedUntil - now) / 1000) : 0
  const locked = secondsLeft > 0

  // Perbarui hitung mundur tiap detik selama form masih terkunci
  useEffect(() => {
    if (!locked) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [locked])

  // Dipanggil saat login gagal (atau server balas HTTP 429) untuk menambah hitungan / mengunci form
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

  // Dipanggil saat login berhasil untuk menghapus catatan gagal
  const resetAttempts = useCallback(() => {
    const clean = { count: 0, lockedUntil: 0 }
    writeLimit(scope, clean)
    setState(clean)
  }, [scope])

  return { locked, secondsLeft, recordFailure, resetAttempts }
}
