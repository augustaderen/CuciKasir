// Halaman "Masuk ke Dashboard Admin" (/admin/masuk). Setelah berhasil masuk -> dashboard admin.
import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import { useToast } from '../components/ui.jsx'
import { AuthShell, ErrorText, Field, PasswordInput, authButton, authInput } from '../components/AuthCard.jsx'

export default function Login() {
  const { user, login } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to="/admin" replace />

  const submit = async (e) => {
    e.preventDefault()
    if (!id.trim() || !pw) return setErr('Isi email/No. WhatsApp dan kata sandi.')
    setBusy(true)
    setErr('')
    try {
      await login(id, pw)
      nav('/admin', { replace: true })
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Masuk ke Dashboard Admin" sub="Kelola operasional kasir, antrean cucian, dan laporan omzet cabang.">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Email / No. WhatsApp" htmlFor="adm-id">
          <input id="adm-id" value={id} onChange={(e) => setId(e.target.value)} placeholder="admin@berkahlaundry.id" autoComplete="username" className={authInput} />
        </Field>
        <Field
          label="Kata Sandi"
          htmlFor="adm-pw"
          aside={
            <button type="button" onClick={() => toast('Fitur lupa kata sandi belum tersedia')} className="text-[11.5px] font-bold text-indigo-700 hover:underline">
              Lupa kata sandi?
            </button>
          }
        >
          <PasswordInput id="adm-pw" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" />
        </Field>
        <button type="submit" disabled={busy} className={authButton + ' !mt-[18px]'}>
          {busy ? 'Memproses...' : <>Masuk Sekarang <ArrowRight size={15} /></>}
        </button>
        <ErrorText>{err}</ErrorText>
      </form>
      <p className="mt-[22px] text-center text-[13px] text-slate-600">
        Belum punya akun?{' '}
        <Link to="/admin/daftar" className="ml-1 font-bold text-indigo-700 hover:underline">
          Daftar Admin Baru
        </Link>
      </p>
    </AuthShell>
  )
}
