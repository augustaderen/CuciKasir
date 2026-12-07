// Halaman "Masuk ke Dashboard Admin" (/admin/masuk). Setelah berhasil masuk -> dashboard admin.
import { useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import { useToast } from '../components/ui.jsx'
import { AuthShell, ErrorText, Field, PasswordInput, authButton, authInput } from '../components/AuthCard.jsx'

export default function Login() {
  const { user, login, resetPassword } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [mode, setMode] = useState('login') // 'login' | 'reset'
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const [rEmail, setREmail] = useState('')
  const [rPhone, setRPhone] = useState('')
  const [rPw, setRPw] = useState('')
  const [rPw2, setRPw2] = useState('')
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

  const submitReset = async (e) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(rEmail.trim())) return setErr('Masukkan email admin yang valid.')
    if (rPhone.replace(/\D/g, '').length < 8) return setErr('Masukkan No. WhatsApp terdaftar minimal 8 digit.')
    if (rPw.length < 6) return setErr('Kata sandi baru minimal 6 karakter.')
    if (rPw !== rPw2) return setErr('Konfirmasi kata sandi tidak cocok.')
    setBusy(true)
    setErr('')
    try {
      const res = await resetPassword({ email: rEmail, phone: rPhone, password: rPw, passwordConfirmation: rPw2 })
      toast(res?.message || 'Kata sandi berhasil diperbarui.')
      setId(rEmail.trim())
      setPw('')
      setRPw('')
      setRPw2('')
      setMode('login')
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }

  if (mode === 'reset') {
    return (
      <AuthShell title="Reset Kata Sandi Admin" sub="Verifikasi email dan No. WhatsApp admin yang terdaftar untuk membuat kata sandi baru.">
        <form onSubmit={submitReset} noValidate className="space-y-4">
          <Field label="Email Admin Terdaftar" htmlFor="rst-email">
            <input id="rst-email" type="email" value={rEmail} onChange={(e) => setREmail(e.target.value)} placeholder="admin@cahayalaundry.com" className={authInput} />
          </Field>
          <Field label="No. WhatsApp Terdaftar" htmlFor="rst-phone">
            <input id="rst-phone" type="tel" value={rPhone} onChange={(e) => setRPhone(e.target.value)} placeholder="081234567890" className={authInput} />
          </Field>
          <Field label="Kata Sandi Baru" htmlFor="rst-pw">
            <PasswordInput id="rst-pw" value={rPw} onChange={(e) => setRPw(e.target.value)} placeholder="Minimal 6 karakter" />
          </Field>
          <Field label="Konfirmasi Kata Sandi Baru" htmlFor="rst-pw2">
            <PasswordInput id="rst-pw2" value={rPw2} onChange={(e) => setRPw2(e.target.value)} placeholder="Ulangi kata sandi baru" />
          </Field>
          <button type="submit" disabled={busy} className={authButton + ' !mt-[18px]'}>
            {busy ? 'Menyimpan...' : <>Simpan Kata Sandi Baru <ArrowRight size={15} /></>}
          </button>
          <ErrorText>{err}</ErrorText>
        </form>
        <p className="mt-[22px] text-center text-[13px] text-slate-600">
          <button type="button" onClick={() => { setErr(''); setMode('login') }} className="inline-flex items-center gap-1 font-bold text-indigo-700 hover:underline">
            <ArrowLeft size={14} /> Kembali ke Halaman Masuk
          </button>
        </p>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Masuk ke Dashboard Admin" sub="Kelola operasional kasir, antrean cucian, dan laporan omzet cabang.">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Email / No. WhatsApp" htmlFor="adm-id">
          <input id="adm-id" value={id} onChange={(e) => setId(e.target.value)} placeholder="admin@cahayalaundry.com" autoComplete="username" className={authInput} />
        </Field>
        <Field
          label="Kata Sandi"
          htmlFor="adm-pw"
          aside={
            <button type="button" onClick={() => { setErr(''); setREmail(id.includes('@') ? id : ''); setMode('reset') }} className="text-[11.5px] font-bold text-indigo-700 hover:underline">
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
