import { useState } from 'react'
import Modal from './Modal'
import { useApp } from '../context/AppContext'
import { DEMO } from '../services'
import { DEMO_CASHIERS } from '../mocks/data'
export default function LoginModal() {
  const { login, closeLogin } = useApp()
  const [code, setCode] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const submit = async e => {
    e.preventDefault()
    if (!/^[A-Za-z]{3}-\d{4}$/.test(code.trim())) return setErr('Format kode: KSR-0000')
    setBusy(true); setErr('')
    try { await login(code) } catch (x) { setErr(x.response?.data?.message || x.message) } finally { setBusy(false) }
  }
  return <Modal title="Masuk ke CuciKasir" onClose={closeLogin}>
    <form onSubmit={submit}>
      <p className="text-sm text-slate-500 mb-3">Gunakan kode akses kasir dari Admin untuk memulai shift.</p>
      <label className="lbl">Kode Unik Kasir</label>
      <input className="inp" autoFocus value={code} onChange={e=>setCode(e.target.value)} placeholder="KSR-8492"/>
      {err && <div className="err" role="alert">{err}</div>}
      <button className="btn w-full mt-3" disabled={busy}>{busy?'Memeriksa...':'Masuk Sekarang'}</button>
    </form>
    {DEMO && <div className="mt-4 text-xs bg-amber-50 border border-amber-200 rounded-lg p-2 text-amber-800">
      <b>DEMO MODE – simulasi lokal, bukan autentikasi produksi.</b> Kode contoh: {DEMO_CASHIERS.map(c=>c.code).join(', ')}</div>}
  </Modal>
}