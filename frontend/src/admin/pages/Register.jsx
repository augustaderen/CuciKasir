// Halaman "Daftar Akun Admin" (/admin/daftar). Setelah berhasil -> otomatis masuk ke dashboard admin.
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import { useToast } from '../components/ui.jsx'
import { AuthShell, ErrorText, Field, PasswordInput, authButton, authInput } from '../components/AuthCard.jsx'

export default function Register() {
  const { user, register } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [f, setF] = useState({ name: '', outlet: '', phone: '', email: '', pw: '', pw2: '' })
  const [agree, setAgree] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to="/admin" replace />
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (!f.name.trim() || !f.outlet.trim() || !f.phone.trim() || !f.email.trim() || !f.pw || !f.pw2) return setErr('Semua kolom wajib diisi.')
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return setErr('Format email belum benar.')
    if (f.phone.replace(/\D/g, '').length < 9) return setErr('Nomor WhatsApp minimal 9 angka.')
    if (f.pw.length < 8) return setErr('Kata sandi minimal 8 karakter.')
    if (f.pw !== f.pw2) return setErr('Konfirmasi sandi tidak sama.')
    if (!agree) return setErr('Centang persetujuan Syarat & Ketentuan terlebih dulu.')
    setBusy(true)
    setErr('')
    try {
      await register({ name: f.name, outlet: f.outlet, phone: f.phone, email: f.email, password: f.pw })
      toast('Akun berhasil dibuat')
      nav('/admin', { replace: true })
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }
  const soon = (e) => { e.preventDefault(); toast('Halaman ini belum tersedia') }

  return (
    <AuthShell title="Daftar Akun Admin" sub="Buat akun pengelola untuk mulai mengatur cabang dan kasir laundry Anda." width={475}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Nama Lengkap Admin" htmlFor="r-name">
          <input id="r-name" value={f.name} onChange={set('name')} placeholder="Contoh: Budi Santoso" autoComplete="name" className={authInput} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama Outlet Utama" htmlFor="r-outlet">
            <input id="r-outlet" value={f.outlet} onChange={set('outlet')} placeholder="Berkah Laundry" className={authInput} />
          </Field>
          <Field label="No. WhatsApp Admin" htmlFor="r-phone">
            <input id="r-phone" value={f.phone} onChange={set('phone')} placeholder="0812-3456-7890" inputMode="tel" autoComplete="tel" className={authInput} />
          </Field>
        </div>
        <Field label="Email Admin" htmlFor="r-email">
          <input id="r-email" value={f.email} onChange={set('email')} placeholder="admin@berkahlaundry.id" autoComplete="email" className={authInput} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Buat Kata Sandi" htmlFor="r-pw">
            <PasswordInput id="r-pw" value={f.pw} onChange={set('pw')} placeholder="Min. 8 karakter" />
          </Field>
          <Field label="Konfirmasi Sandi" htmlFor="r-pw2">
            <PasswordInput id="r-pw2" value={f.pw2} onChange={set('pw2')} placeholder="Ulangi kata sandi" />
          </Field>
        </div>
        <label className="flex items-start gap-2.5 pt-1 text-[11.5px] font-semibold leading-[18px] text-slate-700">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-[3px] h-[15px] w-[15px] shrink-0 rounded border-slate-300 accent-indigo-600" />
          <span>
            Saya menyetujui{' '}
            <button type="button" onClick={soon} className="font-semibold text-indigo-700 hover:underline">Syarat &amp; Ketentuan</button> serta{' '}
            <button type="button" onClick={soon} className="font-semibold text-indigo-700 hover:underline">Kebijakan Privasi</button> CuciKasir.
          </span>
        </label>
        <button type="submit" disabled={busy} className={authButton + ' !mt-[18px]'}>
          {busy ? 'Memproses...' : 'Buat Akun & Masuk Dashboard'}
        </button>
        <ErrorText>{err}</ErrorText>
      </form>
      <p className="mt-[22px] text-center text-[13px] text-slate-600">
        Sudah memiliki akun admin?{' '}
        <Link to="/admin/masuk" className="ml-1 font-bold text-indigo-700 hover:underline">
          Masuk di sini
        </Link>
      </p>
    </AuthShell>
  )
}
