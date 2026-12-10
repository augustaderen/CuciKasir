import { useState } from 'react'
import Modal from './Modal'
import { useApp } from '../context/AppContext'
import { MAX_LOGIN_ATTEMPTS, useLoginRateLimit } from '../utils/security'

export default function LoginModal() {
  const { login, closeLogin } = useApp()
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  // [Rate Limiting - Kasir] Nyambung ke `utils/security.js` untuk hitung gagal & kunci modal login kasir
  const { locked, secondsLeft, recordFailure, resetAttempts } = useLoginRateLimit('kasir')

  const submit = async e => {
    e.preventDefault()
    if (locked) return // Tolak submit selama form masih dalam masa kunci sementara
    if (!/^[A-Za-z]{3}-\d{4}$/.test(code.trim())) return setErr('Format kode: KSR-0000')
    setBusy(true); setErr('')
    try {
      await login(code.trim().toUpperCase())
      resetAttempts() // Login berhasil -> reset hitungan gagal di `utils/security.js`
    } catch (x) {
      // Catat percobaan gagal (jika backend balas HTTP 429 dari `routes/api.php`, langsung kunci)
      const res = recordFailure(x.response?.status === 429)
      if (res.locked) {
        setErr('') // Peringatan otomatis tampil dari state `locked` dan hilang saat waktu kunci selesai
      } else {
        setErr(`${x.response?.data?.message || x.message} (Percobaan ${res.attempts}/${MAX_LOGIN_ATTEMPTS})`)
      }
    } finally {
      setBusy(false)
    }
  }

  return <Modal title="Masuk ke KasirCuci" onClose={closeLogin}>
    <form onSubmit={submit}>
      <p className="text-sm text-slate-500 mb-3">Gunakan kode akses kasir dari Admin untuk memulai shift.</p>
      <label className="lbl">Kode Unik Kasir</label>
      {/* [Rate Limiting] Input & tombol otomatis dikunci saat mencapai batas gagal (... kali) */}
      <input className="inp" autoFocus disabled={locked} value={code} onChange={e=>setCode(e.target.value)} placeholder="KSR-8492"/>
      {(locked || err) && (
        <div className="err" role="alert">
          {locked ? `Terlalu banyak percobaan login gagal (${MAX_LOGIN_ATTEMPTS}x). Coba lagi dalam ${secondsLeft} detik.` : err}
        </div>
      )}
      <button className="btn w-full mt-3 disabled:opacity-60" disabled={busy || locked}>
        {locked ? `Diblokir sementara (${secondsLeft} dtk)` : busy ? 'Memeriksa...' : 'Masuk Sekarang'}
      </button>
    </form>
  </Modal>
}
