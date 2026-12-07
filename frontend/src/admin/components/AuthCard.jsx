// Bagian bersama halaman Masuk & Daftar admin: kerangka kartu, kolom isian, kolom nomor HP (angka saja), kolom kata sandi (ada ikon mata).
import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export const authInput =
  'h-[43px] w-full rounded-xl bg-[#f0f4ff] px-4 text-[13.5px] text-slate-800 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-200'
export const authButton =
  'flex h-[43px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 text-[13.5px] font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60'

export function AuthShell({ title, sub, width = 435, children }) {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f8f9fd] px-5 py-12">
      <div className="w-full rounded-[24px] bg-white px-6 pb-[30px] pt-[34px] shadow-[0_12px_34px_rgba(15,23,42,0.08)] sm:px-8" style={{ maxWidth: width }}>
        <div className="flex items-center justify-center gap-2">
          <img src={import.meta.env.BASE_URL + 'logo.png'} alt="" className="h-[27px] w-auto" />
          <span className="text-[20px] font-semibold tracking-tight text-slate-900">KasirCuci</span>
        </div>
        <h1 className="mt-[22px] text-center text-[21px] font-semibold tracking-tight text-slate-900">{title}</h1>
        <p className="mx-auto mt-1.5 max-w-[340px] text-center text-[13px] leading-5 text-slate-600">{sub}</p>
        <div className="mt-[26px]">{children}</div>
      </div>
    </main>
  )
}

export function Field({ label, htmlFor, aside, children }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <label htmlFor={htmlFor} className="text-[11.5px] font-bold text-slate-800">
          {label}
        </label>
        {aside}
      </div>
      <div className="mt-2">{children}</div>
    </div>
  )
}

/**
 * Kolom nomor HP / WhatsApp: hanya angka. Huruf, spasi, dan simbol (termasuk yang di-paste) otomatis dibuang.
 * Pakai: <PhoneInput id="phone" value={f.phone} onChange={(v) => setF({ ...f, phone: v })} />
 * Catatan: onChange menerima STRING angka yang sudah bersih, bukan event.
 */
export function PhoneInput({ id, value, onChange, placeholder = '081234567890' }) {
  return (
    <input
      id={id}
      type="tel"
      inputMode="numeric"
      pattern="[0-9]*"
      maxLength={15}
      autoComplete="tel"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
      placeholder={placeholder}
      className={authInput}
    />
  )
}

export function PasswordInput({ id, value, onChange, placeholder }) {
  const [show, setShow] = useState(false)
  return (
    <span className="relative block">
      <input id={id} type={show ? 'text' : 'password'} value={value} onChange={onChange} placeholder={placeholder} autoComplete="off" className={authInput + ' pr-11'} />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800">
        {show ? <Eye size={17} /> : <EyeOff size={17} />}
      </button>
    </span>
  )
}

export const ErrorText = ({ children }) => (children ? <p role="alert" className="mt-3 text-center text-[12px] font-semibold text-red-600">{children}</p> : null)