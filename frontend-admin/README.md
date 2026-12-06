# KasirCuci — Dashboard Admin (revisi)

Vite + React 18 + Tailwind CSS v3 + Lucide Icons. Font Plus Jakarta Sans & JetBrains Mono
dipasang lewat paket `@fontsource` (tidak butuh internet saat dijalankan).

```bash
npm install
npm run dev       # development
npm run build     # produksi -> dist/
npm run preview
```

## Halaman (HashRouter)
| Route | Halaman |
|---|---|
| `#/` | Pilih Peran Akses |
| `#/admin` | Dashboard Pengaturan Admin (5 tab: Toko & Cabang, Layanan & Parfum, Transaksi & Ongkir, Kasir & Kurir, Template Chat) |
| `#/admin/antrean` | Antrean & Dapur (ringkasan pantauan + tabel rincian) |

- `base: './'` di `vite.config.js` → hasil build bisa di-host di subfolder (mis. GitHub Pages).
- State bersama (nama toko, alamat, nomor CS, tarif kiloan) ada di `src/store.jsx` dan langsung
  memengaruhi **Pratinjau Tampilan Struk**.
- Pop up (Tambah Cabang, Unggah Logo, Tambah Kecepatan, Tambah Aroma) memakai komponen `Modal` di `src/components/ui.jsx`.
- Data masih dummy (hardcode di tiap halaman).
