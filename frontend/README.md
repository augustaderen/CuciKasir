# KasirCuci – Frontend Role Kasir

React + Vite + Tailwind v4. **DEMO MODE** (default): data disimpan di `localStorage`, login & QRIS hanya simulasi — bukan sistem produksi.

## Menjalankan (di folder proyek `kasircuci` Anda)
1. Salin isi ZIP ke proyek (timpa `package.json`, `index.html`, `vite.config.js`, `src/`).
2. `npm install`
3. `copy .env.example .env` (PowerShell) lalu `npm run dev` → http://localhost:5173
4. Login demo: `KSR-8492` (Berkah Laundry) atau `KSR-1001` (Cahaya Laundry – nota berganti identitas toko).
5. Reset data demo: hapus `ck_orders` & `ck_session` di localStorage (DevTools → Application).

## Struktur
`mocks/data.js` (outlet, tarif, hak akses status) · `services/` (demo vs API, axios) · `context/AppContext.jsx` (state bersama) · `utils/money.js` (rumus Rupiah) · `components/` · `pages/` (Pos, Riwayat, Antrean).

## Catatan
- Cetak nota: CSS `@media print` ukuran 80 mm (`index.css`).
- Mode API: set `VITE_DEMO_MODE=false` + `VITE_API_BASE_URL`. Path endpoint masih asumsi; lihat `API_INTEGRATION.md`.
- Status pesanan (masuk → proses → siap → selesai, batal) terpisah dari status bayar.

## Revisi 1
`npm install` (dependency baru: `leaflet`) · `npm test` menjalankan tes logika bisnis · detail perubahan di `CHANGELOG.md`.
Peta memakai tile OpenStreetMap & Nominatim publik (perlu internet; batasi pemakaian untuk produksi).
