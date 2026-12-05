import { useEffect, useRef, useState } from 'react'
import { MapPin, Search, LocateFixed } from 'lucide-react'
const DEFAULT = [-6.2, 106.8166] // Jakarta; hanya posisi awal peta, BUKAN lokasi terpilih
// Leaflet + OpenStreetMap (tanpa API key). Geocoding: Nominatim publik (batas pemakaian wajar).
export default function LocationPicker({ value, onChange, onFail }) {
  const box = useRef(), mapRef = useRef(), markRef = useRef(), Lref = useRef()
  const [q, setQ] = useState(''), [msg, setMsg] = useState(''), [failed, setFailed] = useState(false)
  const place = (lat, lng, zoom) => {
    const L = Lref.current, map = mapRef.current; if (!L || !map) return
    if (!markRef.current) {
      markRef.current = L.marker([lat, lng], { draggable:true, icon:L.divIcon({ html:'<div style="font-size:28px;line-height:28px">📍</div>', className:'', iconSize:[28,28], iconAnchor:[14,28] }) }).addTo(map)
      markRef.current.on('dragend', e => { const p = e.target.getLatLng(); onChange({ lat:+p.lat.toFixed(6), lng:+p.lng.toFixed(6) }) })
    } else markRef.current.setLatLng([lat, lng])
    if (zoom) map.setView([lat, lng], zoom)
    onChange({ lat:+lat.toFixed(6), lng:+lng.toFixed(6) })
  }
  useEffect(() => {
    let dead = false
    ;(async () => {
      try {
        const L = (await import('leaflet')).default; await import('leaflet/dist/leaflet.css')
        if (dead) return
        Lref.current = L
        const map = L.map(box.current).setView(value ? [value.lat, value.lng] : DEFAULT, value ? 16 : 11)
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom:19, attribution:'© OpenStreetMap' })
          .on('tileerror', () => setMsg('Sebagian peta gagal dimuat. Periksa koneksi internet.')).addTo(map)
        map.on('click', e => place(e.latlng.lat, e.latlng.lng))
        mapRef.current = map
        if (value) place(value.lat, value.lng)
      } catch { setFailed(true); onFail?.(true) }
    })()
    return () => { dead = true; mapRef.current?.remove(); mapRef.current = markRef.current = null }
  }, []) // eslint-disable-line
  const search = async () => {
    if (!q.trim()) return
    setMsg('Mencari…')
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`)
      const j = await r.json()
      if (!j.length) return setMsg('Lokasi tidak ditemukan. Klik langsung pada peta.')
      place(+j[0].lat, +j[0].lon, 17); setMsg('')
    } catch { setMsg('Pencarian lokasi tidak tersedia. Klik langsung pada peta.') }
  }
  const locate = () => navigator.geolocation
    ? navigator.geolocation.getCurrentPosition(p => { place(p.coords.latitude, p.coords.longitude, 17); setMsg('') }, () => setMsg('Izin lokasi ditolak/tidak tersedia.'))
    : setMsg('Browser tidak mendukung geolokasi.')
  if (failed) return <div className="text-xs bg-amber-50 border border-amber-200 rounded-lg p-2 text-amber-800">Peta gagal dimuat. Isi alamat manual; titik koordinat belum terverifikasi.</div>
  return <div className="space-y-2">
    <div className="flex gap-1"><input className="inp" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==='Enter'&&(e.preventDefault(),search())} placeholder="Cari lokasi/alamat…"/>
      <button type="button" className="btn2" onClick={search} aria-label="Cari"><Search size={14}/></button><button type="button" className="btn2" onClick={locate} aria-label="Lokasi saya"><LocateFixed size={14}/></button></div>
    <div ref={box} className="h-56 rounded-lg border z-0"/>
    <div className="text-xs text-slate-600 flex items-center gap-1"><MapPin size={12}/>{value ? `Titik: ${value.lat}, ${value.lng} (geser pin untuk menyesuaikan)` : 'Klik peta untuk memilih titik pengantaran'}</div>
    {msg && <div className="text-xs text-amber-700">{msg}</div>}
  </div>
}
