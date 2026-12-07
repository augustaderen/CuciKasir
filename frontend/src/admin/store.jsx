// State bersama (React Context): data toko, cabang, tarif kiloan, dan batas radius antar. Dipakai form di tab & Pratinjau Struk agar selalu sinkron.
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { http } from '../services/http'
import { DEMO } from '../services'
import { useAuth } from './auth.jsx'

export const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID')
export const onlyDigits = (s) => String(s).replace(/\D/g, '')

const Ctx = createContext(null)
export const useAdmin = () => useContext(Ctx)

export function AdminProvider({ children }) {
  const { user } = useAuth()
  const [shop, setShop] = useState({ name: '', address: '', logo: null })
  const [maxRadiusKm, setMaxRadiusKm] = useState(5)
  const [outlets, setOutlets] = useState([
    { id: 1, code: 'OUTLET-01', name: 'Pusat Diponegoro', addr: 'Jl. Mawar No. 12, Sleman', wa: '0812-3456-7890', tag: 'Cabang Utama', main: true },
    { id: 2, code: 'OUTLET-02', name: 'Kaliurang Sleman', addr: 'Jl. Kaliurang KM 5.2, Pogung', wa: '0812-9988-7711', tag: 'Cabang Slamet Riyadi', main: false },
  ])
  const [kiloan, setKiloan] = useState([
    { id: 1, name: 'Cuci Komplit (Cuci + Kering + Setrika)', desc: 'Pakaian dicuci bersih, dikeringkan mesin, dan disetrika rapi wangi', price: 7000 },
    { id: 2, name: 'Kering Lipat (Tanpa Setrika Halus)', desc: 'Pakaian dicuci dan dikeringkan mesin maksimal, dilipat rapi siap simpan', price: 5000 },
    { id: 3, name: 'Setrika Saja (Setrika Uap Presisi)', desc: 'Layanan setrika uap halus untuk pakaian kering dari rumah', price: 4500 },
  ])

  // Saat mode API aktif dan admin sudah login, muat data toko, radius antar, & layanan langsung dari Laravel/Supabase.
  useEffect(() => {
    if (DEMO || !user) return
    http.get('/admin/settings').then(({ data }) => {
      const s = data?.data
      if (s?.outlet_name) {
        setShop(prev => ({ ...prev, name: s.outlet_name, address: s.outlet_address || prev.address }))
      }
      if (s?.max_delivery_radius_km != null) {
        setMaxRadiusKm(Number(s.max_delivery_radius_km))
      }
    }).catch(() => {})
    http.get('/services').then(({ data }) => {
      const list = (data?.data || []).filter(p => p.unit === 'kg')
      if (list.length) {
        setKiloan(list.map(p => ({ id: p.id, name: p.name, desc: p.category?.name || 'Cuci Kiloan', price: Number(p.price) })))
      }
    }).catch(() => {})
  }, [user])

  const saveMaxRadius = useCallback(async (km) => {
    const val = Number(km)
    if (!Number.isFinite(val) || val <= 0 || val > 100) {
      throw new Error('Radius harus antara 1 sampai 100 km.')
    }
    if (!DEMO && user) {
      await http.put('/admin/settings', { max_delivery_radius_km: val })
    }
    setMaxRadiusKm(val)
    return val
  }, [user])

  return (
    <Ctx.Provider value={{ shop, setShop, maxRadiusKm, setMaxRadiusKm, saveMaxRadius, outlets, setOutlets, kiloan, setKiloan }}>
      {children}
    </Ctx.Provider>
  )
}
