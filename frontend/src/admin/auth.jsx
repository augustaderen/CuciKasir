// Login admin. Mode DEMO (bawaan, sama seperti kasir): akun disimpan di browser, tanpa server.
// Mode API (VITE_DEMO_MODE=false): memakai Laravel -> POST /auth/login (sudah ada) dan POST /auth/register (BELUM ada di backend).
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { http, setAuthToken } from '../services/http'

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
  async resetPassword({ email, phone, password }) {
    const key = email.trim().toLowerCase()
    const list = read(localStorage, ACCOUNTS, SEED)
    const idx = list.findIndex((a) => a.email.toLowerCase() === key && num(a.phone) === num(phone))
    if (idx < 0) throw new Error('Email atau No. WhatsApp admin tidak cocok.')
    list[idx] = { ...list[idx], password }
    write(localStorage, ACCOUNTS, list)
    return wait({ message: 'Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru.' })
  },
  async logout() {},
}

// ---------- API Laravel ----------
const apiError = (e) => {
  const r = e.response
  if (!r) return new Error('Tidak dapat terhubung ke server. Coba lagi nanti.')
  if (r.status === 401) return new Error('Email atau kata sandi salah.')
  if (r.status === 422) return new Error(Object.values(r.data?.errors ?? {})[0]?.[0] ?? r.data?.message ?? 'Data belum valid.')
  return new Error(r.data?.message ?? 'Terjadi kesalahan pada server.')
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
  async resetPassword({ email, phone, password, passwordConfirmation }) {
    try {
      const body = { email: email.trim(), phone: phone.trim(), password, password_confirmation: passwordConfirmation ?? password }
      return (await http.post('/auth/reset-password', body)).data
    } catch (e) { throw apiError(e) }
  },
  async logout() { await http.post('/auth/logout').catch(() => {}) },
}
const svc = DEMO ? demo : api

const Ctx = createContext({ user: null })
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => read(sessionStorage, SESSION, null)?.user ?? null)

  // Muat ulang halaman: pulihkan token (mode API) dan cek masih berlaku
  useEffect(() => {
    const s = read(sessionStorage, SESSION, null)
    if (!s?.token || DEMO) return
    setAuthToken(s.token)
    http.get('/auth/me').catch(() => { setAuthToken(null); sessionStorage.removeItem(SESSION); setUser(null) })
  }, [])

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
    resetPassword: async (d) => svc.resetPassword(d),
    logout: async () => { await svc.logout(); setAuthToken(null); sessionStorage.removeItem(SESSION); setUser(null) },
  }), [user, start])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
