# Changelog (revisi 1)
- **Outlet:** transaksi demo disimpan per outlet (`ck_orders_<outletId>`); Riwayat, Antrean, statistik memakai data outlet aktif. Migrasi otomatis dari `ck_orders` lama (tanpa duplikasi; backup `ck_orders_legacy_backup`).
- **Nomor nota:** `utils/invoice.js` – counter per outlet+hari yang terpisah dari daftar order (tidak pernah dipakai ulang); order duplikat ditolak; guard klik ganda. API MODE: nomor dari backend.
- **Nota:** label pembayaran sesuai data (LUNAS / TUNAI, LUNAS / QRIS, BELUM LUNAS / BAYAR NANTI atau COD); koordinat antar ditampilkan.
- **Reset Form:** modal konfirmasi (pakai komponen Modal).
- **QRIS (simulasi):** `QrisModal` – menunggu (countdown 60 dtk), berhasil, gagal, kedaluwarsa, coba lagi, batal. Lunas hanya jika berhasil untuk total yang sama; ubah total membatalkan status berhasil.
- **Peta pengantaran:** `LocationPicker` (Leaflet + OpenStreetMap, pencarian Nominatim, geolokasi lewat tombol, pin bisa digeser, lat/lng disimpan di order). Fallback alamat manual jika peta gagal dimuat. **Dependency baru: `leaflet`.**
- **WhatsApp:** `utils/whatsapp.js` + tombol "Buka WhatsApp" (wa.me). Tidak ditandai terkirim. API MODE: `svc.notify` via backend.
- **Sinkronisasi:** error simpan/muat tampil sebagai banner; transisi status divalidasi ulang di context; state dikosongkan saat ganti akun.
- **Tes:** `npm test` (node:test) untuk nomor nota, kalkulasi, validasi telepon, pesan WA.
