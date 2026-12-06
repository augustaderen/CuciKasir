import { useState } from 'react'
import Modal from './Modal'
import { useApp } from '../context/AppContext'
import { DEMO } from '../services'

export default function LoginModal() {
  const { login, closeLogin } = useApp()
  const [code, setCode] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async e => {
    e.preventDefault()
    if (DEMO) {
      if (!/^[A-Za-z]{3}-\d{4}$/.test(code.trim())) return setErr('Format kode: KSR-0000')
    } else {
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr('Masukkan email yang valid.')
      if (password.length < 6) return setErr('Kata sandi minimal 6 karakter.')
    }
    setBusy(true); setErr('')
    try {
      await login(DEMO ? code : { email, password })
    } catch (x) {
      setErr(x.response?.data?.message || x.message)
    } finally {
      setBusy(false)
    }
  }

  return <Modal title="Masuk ke KasirCuci" onClose={closeLogin}>
    <form onSubmit={submit}>
      {DEMO ? <>
        <p className="text-sm text-slate-500 mb-3">Gunakan kode akses kasir dari Admin untuk memulai shift.</p>
        <label className="lbl">Kode Unik Kasir</label>
        <input className="inp" autoFocus value={code} onChange={e=>setCode(e.target.value)} placeholder="KSR-8492"/>
      </> : <>
        <p className="text-sm text-slate-500 mb-3">Masuk dengan akun Kasir atau Admin yang terdaftar di sistem.</p>
        <label className="lbl">Email</label>
        <input className="inp mb-2.5" type="email" autoFocus value={email} onChange={e=>setEmail(e.target.value)} placeholder="kasir@cahayalaundry.com"/>
        <label className="lbl">Kata Sandi</label>
        <input className="inp" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••"/>
      </>}
      {err && <div className="err" role="alert">{err}</div>}
      <button className="btn w-full mt-3" disabled={busy}>{busy?'Memeriksa...':'Masuk Sekarang'}</button>
    </form>
  </Modal>
}
