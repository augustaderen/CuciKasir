// Halaman "Masuk ke Dashboard Admin" (/admin/masuk). Setelah berhasil masuk -> dashboard admin.
import { useEffect, useState } from 'react'
import { ArrowRight, Mail, RefreshCw, X } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import { useToast } from '../components/ui.jsx'
import { AuthShell, ErrorText, Field, PasswordInput, authButton, authInput } from '../components/AuthCard.jsx'
import { MAX_LOGIN_ATTEMPTS, useLoginRateLimit } from '../../utils/security'
import Captcha, { useCaptcha } from '../components/Captcha.jsx'

function ResetPasswordPopup({ open, initialEmail, onClose, onSuccess }) {
  const { sendResetCode, resetPassword } = useAuth()
  const toast = useToast()
  const [step, setStep] = useState(1) // 1 = masukkan email & kirim kode, 2 = paste kode & kata sandi baru
  const [email, setEmail] = useState(initialEmail || '')
  const [code, setCode] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (!open) return
    setEmail(initialEmail || '')
    setStep(1)
    setCode('')
    setPw('')
    setPw2('')
    setErr('')
    setInfo('')
    setCooldown(0)
  }, [open, initialEmail])

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  if (!open) return null

  const handleSendCode = async (e) => {
    if (e) e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr('Masukkan email admin yang valid.')
    setBusy(true)
    setErr('')
    try {
      const res = await sendResetCode(email)
      const hint = res?.debug_code ? ` (Kode dev: ${res.debug_code})` : ''
      setInfo((res?.message || `Kode 6 digit telah dikirim ke ${email.trim()}.`) + hint)
      toast('Kode verifikasi dikirim ke email')
      setStep(2)
      setCooldown(30)
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }

  const handleReset = async (e) => {
    e.preventDefault()
    if (code.replace(/\D/g, '').length !== 6) return setErr('Masukkan kode verifikasi 6 digit dari email Anda.')
    if (pw.length < 6) return setErr('Kata sandi baru minimal 6 karakter.')
    if (pw !== pw2) return setErr('Konfirmasi kata sandi tidak cocok.')
    setBusy(true)
    setErr('')
    try {
      const res = await resetPassword({ email, code: code.replace(/\D/g, ''), password: pw, passwordConfirmation: pw2 })
      toast(res?.message || 'Kata sandi berhasil diperbarui.')
      onSuccess(email.trim())
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-pw-title"
    >
      <div className="w-full max-w-[430px] rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="reset-pw-title" className="text-[18px] font-extrabold text-slate-900">Reset Kata Sandi Admin</h2>
            <p className="mt-1 text-[12.5px] text-slate-500">
              {step === 1
                ? 'Masukkan email admin terdaftar untuk menerima kode verifikasi 6 digit.'
                : `Salin kode 6 digit dari email ${email.trim()} lalu tempel di bawah ini.`}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>

        {step === 1 ? (
          <form onSubmit={handleSendCode} noValidate className="mt-5 space-y-4">
            <Field label="Email Admin Terdaftar" htmlFor="rst-email">
              <input
                id="rst-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@cahayalaundry.com"
                autoFocus
                className={authInput}
              />
            </Field>
            <button type="submit" disabled={busy} className={authButton}>
              {busy ? 'Mengirim kode...' : <><Mail size={15} /> Kirim Kode</>}
            </button>
            <ErrorText>{err}</ErrorText>
          </form>
        ) : (
          <form onSubmit={handleReset} noValidate className="mt-5 space-y-3.5">
            {info && (
              <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-2 text-[12px] font-medium text-indigo-800">
                {info}
              </div>
            )}
            <Field
              label="Kode Verifikasi (6 Digit)"
              htmlFor="rst-code"
              aside={
                <button
                  type="button"
                  disabled={busy || cooldown > 0}
                  onClick={() => handleSendCode()}
                  className="inline-flex items-center gap-1 text-[11.5px] font-bold text-indigo-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
                >
                  <RefreshCw size={12} />
                  {cooldown > 0 ? `Kirim Ulang (${cooldown}d)` : 'Resend Code'}
                </button>
              }
            >
              <input
                id="rst-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Tempel 6 digit kode dari email"
                autoFocus
                className={`${authInput} font-mono tracking-[0.25em]`}
              />
            </Field>
            <Field label="Kata Sandi Baru" htmlFor="rst-pw">
              <PasswordInput id="rst-pw" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Minimal 6 karakter" />
            </Field>
            <Field label="Konfirmasi Kata Sandi Baru" htmlFor="rst-pw2">
              <PasswordInput id="rst-pw2" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="Ulangi kata sandi baru" />
            </Field>
            <button type="submit" disabled={busy} className={authButton + ' !mt-4'}>
              {busy ? 'Menyimpan...' : <>Simpan Kata Sandi Baru <ArrowRight size={15} /></>}
            </button>
            <div className="text-center">
              <button type="button" onClick={() => { setStep(1); setErr(''); setInfo('') }} className="text-[12px] font-semibold text-slate-500 hover:text-indigo-700 hover:underline">
                Ganti email lain
              </button>
            </div>
            <ErrorText>{err}</ErrorText>
          </form>
        )}
      </div>
    </div>
  )
}

export default function Login() {
  const { user, login } = useAuth()
  const nav = useNavigate()
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const [resetOpen, setResetOpen] = useState(false)
  const captcha = useCaptcha()
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  // [Rate Limiting - Admin] Nyambung ke `utils/security.js` untuk hitung gagal & kunci tombol login admin
  const { locked, secondsLeft, recordFailure, resetAttempts } = useLoginRateLimit('admin')
  if (user) return <Navigate to="/admin" replace />

  const submit = async (e) => {
    e.preventDefault()
    if (locked) return // Tolak submit selama form masih dalam masa kunci sementara
    if (!id.trim() || !pw) return setErr('Isi email/No. WhatsApp dan kata sandi.')
    const msg = captcha.check()
    if (msg) return setErr(msg)
    setBusy(true)
    setErr('')
    try {
      try { await login(id, pw) } catch (z) { captcha.reset(); throw z }
      resetAttempts() // Login berhasil -> reset hitungan gagal di `utils/security.js`
      nav('/admin', { replace: true })
    } catch (x) {
      // Catat percobaan gagal (jika backend balas HTTP 429 dari `routes/api.php`, langsung kunci)
      const res = recordFailure(x.status === 429)
      if (res.locked) {
        setErr('') // Peringatan otomatis tampil dari state `locked` dan hilang saat waktu kunci selesai
      } else {
        setErr(`${x.message} (Percobaan ${res.attempts}/${MAX_LOGIN_ATTEMPTS})`)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <AuthShell title="Masuk ke Dashboard Admin" sub="Kelola operasional kasir, antrean cucian, dan laporan omzet cabang.">
        <form onSubmit={submit} noValidate className="space-y-4">
          <Field label="Email / No. WhatsApp" htmlFor="adm-id">
            <input id="adm-id" value={id} onChange={(e) => setId(e.target.value)} placeholder="admin@cahayalaundry.com" autoComplete="username" className={authInput} />
          </Field>
          <Field
            label="Kata Sandi"
            htmlFor="adm-pw"
            aside={
              <button type="button" onClick={() => { setErr(''); setResetOpen(true) }} className="text-[11.5px] font-bold text-indigo-700 hover:underline">
                Lupa kata sandi?
              </button>
            }
          >
            <PasswordInput id="adm-pw" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" />
          </Field>
          <Captcha c={captcha} />
          {/* [Rate Limiting] Nonaktifkan tombol & tampilkan hitung mundur saat terkunci */}
          <button type="submit" disabled={busy || locked} className={authButton + ' !mt-[18px] disabled:opacity-60 disabled:cursor-not-allowed'}>
            {locked ? `Diblokir sementara (${secondsLeft} dtk)` : busy ? 'Memproses...' : <>Masuk Sekarang <ArrowRight size={15} /></>}
          </button>
          <ErrorText>{locked ? `Terlalu banyak percobaan login gagal (${MAX_LOGIN_ATTEMPTS}x). Coba lagi dalam ${secondsLeft} detik.` : err}</ErrorText>
        </form>
        <p className="mt-[22px] text-center text-[13px] text-slate-600">
          Belum punya akun?{' '}
          <Link to="/admin/daftar" className="ml-1 font-bold text-indigo-700 hover:underline">
            Daftar Admin Baru
          </Link>
        </p>
      </AuthShell>

      <ResetPasswordPopup
        open={resetOpen}
        initialEmail={id.includes('@') ? id : ''}
        onClose={() => setResetOpen(false)}
        onSuccess={(savedEmail) => {
          setId(savedEmail)
          setPw('')
          setResetOpen(false)
        }}
      />
    </>
  )
}
