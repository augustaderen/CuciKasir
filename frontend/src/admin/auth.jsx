// Login admin. Mode DEMO (bawaan, sama seperti kasir): akun disimpan di browser, tanpa server.
// Mode API (VITE_DEMO_MODE=false): memakai Laravel -> POST /auth/login (sudah ada) dan POST /auth/register (BELUM ada di backend).
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { http, setAuthToken } from '../services/http'
import { useSessionGuard } from '../utils/security'

const DEMO = import.meta.env.VITE_DEMO_MODE !== 'false'
const SESSION = 'ck_admin_session' // sessionStorage: hilang saat tab ditutup
const ACCOUNTS = 'ck_admin_accounts' // hanya mode DEMO
const SEED = [{ name: 'Super Admin Pusat', outlet: 'Berkah Laundry', phone: '081234567890', email: 'admin@berkahlaundry.id', password: 'admin123' }]

const read = (s, k, d) => { try { return JSON.parse(s.getItem(k)) ?? d } catch { return d } }
const write = (s, k, v) => { try { s.setItem(k, JSON.stringify(v)) } catch { /* abaikan */ } }
const pub = (a) => ({ name: a.name, outlet: a.outlet, phone: a.phone, email: a.email, role: 'admin' })
const num = (v) => String(v || '').replace(/\D/g, '')
const wait = (v) => new Promise((r) => setTimeout(() => r(v), 250))

// ---------- DEMO ----------
const demo = {
  async login(id, password) {
    const key = id.trim().toLowerCase()
    const acc = read(localStorage, ACCOUNTS, SEED).find((a) => a.email.toLowerCase() === key || (num(key).length >= 9 && num(a.phone) === num(key)))
    if (!acc || acc.password !== password) throw new Error('Email/No. WhatsApp atau kata sandi salah.')
    return wait({ token: null, user: pub(acc) })
  },
  async register(d) {
    const list = read(localStorage, ACCOUNTS, SEED)
    if (list.some((a) => a.email.toLowerCase() === d.email.trim().toLowerCase())) throw new Error('Email sudah terdaftar. Silakan masuk.')
    const acc = { name: d.name.trim(), outlet: d.outlet.trim(), phone: d.phone.trim(), email: d.email.trim(), password: d.password }
    write(localStorage, ACCOUNTS, [...list, acc])
    return wait({ token: null, user: pub(acc) })
  },
  async sendResetCode(email) {
    const key = email.trim().toLowerCase()
    const list = read(localStorage, ACCOUNTS, SEED)
    if (!list.some((a) => a.email.toLowerCase() === key)) throw new Error('Email admin tidak ditemukan.')
    const code = String(Math.floor(100000 + Math.random() * 900000))
    write(sessionStorage, `ck_reset_code_${key}`, { code, exp: Date.now() + 600000 })
    return wait({ message: `Kode verifikasi 6 digit telah dikirim ke email ${key}.`, debug_code: code })
  },
  async resetPassword({ email, code, password }) {
    const key = email.trim().toLowerCase()
    const saved = read(sessionStorage, `ck_reset_code_${key}`, null)
    if (!saved || saved.code !== String(code || '').trim() || Date.now() > saved.exp) {
      throw new Error('Kode verifikasi salah atau sudah kedaluwarsa. Silakan kirim ulang kode.')
    }
    const list = read(localStorage, ACCOUNTS, SEED)
    const idx = list.findIndex((a) => a.email.toLowerCase() === key)
    if (idx < 0) throw new Error('Email admin tidak ditemukan.')
    list[idx] = { ...list[idx], password }
    write(localStorage, ACCOUNTS, list)
    sessionStorage.removeItem(`ck_reset_code_${key}`)
    return wait({ message: 'Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru.' })
  },
  async logout() {},
}

// ---------- API Laravel ----------
const apiError = (e) => {
  const r = e.response
  const mk = (msg) => {
    const err = new Error(msg)
    err.status = r?.status
    return err
  }
  if (!r) return mk('Tidak dapat terhubung ke server. Coba lagi nanti.')
  if (r.status === 429) return mk('Terlalu banyak percobaan login. Tunggu 1 menit lalu coba lagi.')
  if (r.status === 401) return mk('Email atau kata sandi salah.')
  if (r.status === 422) return mk(Object.values(r.data?.errors ?? {})[0]?.[0] ?? r.data?.message ?? 'Data belum valid.')
  return mk(r.data?.message ?? 'Terjadi kesalahan pada server.')
}
const fromApi = (d) => {
  if (d.user?.role !== 'admin') throw new Error('Akun ini bukan akun admin.')
  return { token: d.access_token, user: { name: d.user.name, email: d.user.email, phone: d.user.phone, role: 'admin' } }
}
const api = {
  async login(id, password) {
    if (!/^\S+@\S+\.\S+$/.test(id.trim())) throw new Error('Masukkan email yang valid (login dengan No. WhatsApp belum didukung server).')
    try { return fromApi((await http.post('/auth/login', { email: id.trim(), password })).data) } catch (e) { throw apiError(e) }
  },
  // Endpoint ini perlu dibuatkan tim back-end: POST /auth/register -> sama seperti login (access_token + user)
  async register(d) {
    try {
      const body = { name: d.name, outlet_name: d.outlet, phone: d.phone, email: d.email, password: d.password, password_confirmation: d.password, role: 'admin' }
      return fromApi((await http.post('/auth/register', body)).data)
    } catch (e) { throw apiError(e) }
  },
  async sendResetCode(email) {
    try {
      return (await http.post('/auth/forgot-password', { email: email.trim() })).data
    } catch (e) { throw apiError(e) }
  },
  async resetPassword({ email, code, password, passwordConfirmation }) {
    try {
      const body = { email: email.trim(), code: String(code || '').trim(), password, password_confirmation: passwordConfirmation ?? password }
      return (await http.post('/auth/reset-password', body)).data
    } catch (e) { throw apiError(e) }
  },
  async logout() { await http.post('/auth/logout').catch(() => {}) },
}
const svc = DEMO ? demo : api

const Ctx = createContext({ user: null })
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const s = read(sessionStorage, SESSION, null)
    if (s?.token && !DEMO) setAuthToken(s.token)
    return s?.user ?? null
  })

  // Muat ulang halaman: pulihkan token (mode API) dan cek masih berlaku
  useEffect(() => {
    const s = read(sessionStorage, SESSION, null)
    if (!s?.token || DEMO) return
    setAuthToken(s.token)
    http.get('/auth/me').catch(() => { setAuthToken(null); sessionStorage.removeItem(SESSION); setUser(null) })
  }, [])

  const clearLocalSession = useCallback(() => {
    setAuthToken(null)
    sessionStorage.removeItem(SESSION)
    setUser(null)
    // Cegah tombol Back browser masuk kembali ke halaman admin setelah logout
    window.history.replaceState(null, '', '/admin/masuk')
  }, [])

  useSessionGuard({ active: Boolean(user), sessionKey: SESSION, onExpire: clearLocalSession })

  const start = useCallback((r) => {
    if (r.token) setAuthToken(r.token)
    write(sessionStorage, SESSION, r)
    setUser(r.user)
    return r.user
  }, [])
  const value = useMemo(() => ({
    user,
    demo: DEMO,
    login: async (id, pw) => start(await svc.login(id, pw)),
    register: async (d) => start(await svc.register(d)),
    sendResetCode: async (email) => svc.sendResetCode(email),
    resetPassword: async (d) => svc.resetPassword(d),
    logout: async () => { await svc.logout(); clearLocalSession() },
  }), [user, start, clearLocalSession])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
