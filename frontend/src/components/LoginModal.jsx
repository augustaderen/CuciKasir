import { useState } from 'react'
import Modal from './Modal'
import { useApp } from '../context/AppContext'
import { MAX_LOGIN_ATTEMPTS, useLoginRateLimit } from '../utils/security'

export default function LoginModal() {
  const { login, closeLogin } = useApp()
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const { locked, secondsLeft, recordFailure, resetAttempts } = useLoginRateLimit('kasir')

  const submit = async e => {
    e.preventDefault()
    if (locked) return setErr(`Terlalu banyak percobaan login gagal. Coba lagi dalam ${secondsLeft} detik.`)
    if (!/^[A-Za-z]{3}-\d{4}$/.test(code.trim())) return setErr('Format kode: KSR-0000')
    setBusy(true); setErr('')
    try {
      await login(code.trim().toUpperCase())
      resetAttempts()
    } catch (x) {
      const res = recordFailure(x.response?.status === 429)
      if (res.locked) {
        setErr(`Terlalu banyak percobaan login gagal (${MAX_LOGIN_ATTEMPTS}x). Tombol masuk diblokir sementara selama 1 menit.`)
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
