import { useState } from 'react'
import Modal from './Modal'
import { useApp } from '../context/AppContext'

export default function LoginModal() {
  const { login, closeLogin } = useApp()
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async e => {
    e.preventDefault()
    if (!/^[A-Za-z]{3}-\d{4}$/.test(code.trim())) return setErr('Format kode: KSR-0000')
    setBusy(true); setErr('')
    try {
      await login(code.trim().toUpperCase())
    } catch (x) {
      setErr(x.response?.data?.message || x.message)
    } finally {
      setBusy(false)
    }
  }

  return <Modal title="Masuk ke KasirCuci" onClose={closeLogin}>
    <form onSubmit={submit}>
      <p className="text-sm text-slate-500 mb-3">Gunakan kode akses kasir dari Admin untuk memulai shift.</p>
      <label className="lbl">Kode Unik Kasir</label>
      <input className="inp" autoFocus value={code} onChange={e=>setCode(e.target.value)} placeholder="KSR-8492"/>
      {err && <div className="err" role="alert">{err}</div>}
      <button className="btn w-full mt-3" disabled={busy}>{busy?'Memeriksa...':'Masuk Sekarang'}</button>
    </form>
  </Modal>
}
