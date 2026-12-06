// Pembatas mode tamu: kalau belum login, semua tombol dan isian di dalamnya dinonaktifkan (hanya bisa dilihat).
// <fieldset disabled> otomatis menonaktifkan semua button/input/select/textarea di dalamnya.
import { useAuth } from '../auth.jsx'

export default function Gate({ children }) {
  const { user } = useAuth()
  return (
    <fieldset disabled={!user} className="contents">
      {children}
    </fieldset>
  )
}
