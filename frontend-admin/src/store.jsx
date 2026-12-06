// State bersama (React Context): data toko, cabang, dan tarif kiloan. Dipakai form di tab & Pratinjau Struk agar selalu sinkron.
import { createContext, useContext, useState } from 'react'

export const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID')
export const onlyDigits = (s) => String(s).replace(/\D/g, '')

const Ctx = createContext(null)
export const useAdmin = () => useContext(Ctx)

export function AdminProvider({ children }) {
  const [shop, setShop] = useState({ name: 'Berkah Laundry', address: 'Jl. Mawar No. 12, RT 03/05, Sleman, D.I. Yogyakarta', logo: null })
  const [outlets, setOutlets] = useState([
    { id: 1, code: 'OUTLET-01', name: 'Pusat Diponegoro', addr: 'Jl. Mawar No. 12, Sleman', wa: '0812-3456-7890', tag: 'Cabang Utama', main: true },
    { id: 2, code: 'OUTLET-02', name: 'Kaliurang Sleman', addr: 'Jl. Kaliurang KM 5.2, Pogung', wa: '0812-9988-7711', tag: 'Cabang Slamet Riyadi', main: false },
  ])
  const [kiloan, setKiloan] = useState([
    { id: 1, name: 'Cuci Komplit (Cuci + Kering + Setrika)', desc: 'Pakaian dicuci bersih, dikeringkan mesin, dan disetrika rapi wangi', price: 8000 },
    { id: 2, name: 'Kering Lipat (Tanpa Setrika Halus)', desc: 'Pakaian dicuci dan dikeringkan mesin maksimal, dilipat rapi siap simpan', price: 6000 },
    { id: 3, name: 'Setrika Saja (Setrika Uap Presisi)', desc: 'Layanan setrika uap halus untuk pakaian kering dari rumah', price: 5000 },
  ])
  return <Ctx.Provider value={{ shop, setShop, outlets, setOutlets, kiloan, setKiloan }}>{children}</Ctx.Provider>
}
