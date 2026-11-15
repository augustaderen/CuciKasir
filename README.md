# CuciKasir (Sistem Kasir & Operasional Laundry)

CuciKasir adalah backend sistem POS (Point of Sale) dan manajemen operasional laundry terpadu berbasis **Laravel 11** dan **RESTful API** dengan autentikasi **JWT (JSON Web Token)**. Sistem ini dirancang untuk menangani alur transaksi laundry mulai dari penerimaan pakaian di kasir, monitoring proses cuci di bagian produksi/antrean, hingga pengantaran oleh kurir dan laporan keuangan untuk admin.

---

## 🚀 Fitur Utama

### 1. Autentikasi & Multi-Role (RBAC)
Mendukung 4 level hak akses pengguna:
- **Admin**: Akses penuh ke dashboard analitik omzet harian/bulanan, manajemen pengguna/karyawan, serta pengelolaan master data kategori dan layanan/produk.
- **Kasir**: Melakukan transaksi kasir (POS), lookup data pelanggan (didukung caching), perhitungan otomatis diskon/promo di server, pembuatan invoice, dan penerimaan order.
- **Antrean / Bagian Cuci**: Pelacakan status pengerjaan cucian (*waiting* ➔ *washing* ➔ *drying* ➔ *ironing* ➔ *ready*) lengkap dengan monitoring deadline pengerjaan.
- **Kurir**: Pengambilan tugas antar/jemput cucian, rincian alamat pelanggan, konfirmasi status pengiriman (*delivered*), serta riwayat logistik.

### 2. POS Laundry & Perhitungan Otomatis
- Kalkulasi total belanja, diskon, dan pajak dilakukan secara aman di sisi server (*server-side calculation*).
- Pembuatan nomor invoice otomatis dan pelacakan status pembayaran (*unpaid*, *paid*).

### 3. Monitoring Antrean & Produksi
- Board antrean pesanan untuk memantau beban cucian yang sedang diproses.
- Notifikasi pembaruan status pengerjaan yang terhubung dengan template WhatsApp.

### 4. Manajemen Kurir & Logistik
- Antrean pesanan siap antar (*ready for delivery*).
- Fitur klaim tugas antar mandiri oleh kurir atau penugasan langsung oleh kasir.
- Pencatatan bukti & koordinasi pengiriman.

---

## 🛠️ Tech Stack

- **Framework**: PHP 8.2+ / Laravel 11
- **Authentication**: `tymon/jwt-auth` (Stateless Token-based Auth)
- **Database**: MySQL / PostgreSQL / SQLite
- **Testing**: PHPUnit / Laravel Test Suite
- **Integration**: WhatsApp Notification Service Ready

---

## 📂 Struktur Endpoint Utama (API)

| Kategori | Method | Endpoint | Akses Role | Keterangan |
|---|---|---|---|---|
| **Auth** | `POST` | `/api/auth/login` | Public | Login pengguna & perolehan token JWT |
| | `GET` | `/api/auth/me` | Authenticated | Profil pengguna yang sedang login |
| | `POST` | `/api/auth/logout` | Authenticated | Invalidate token |
| **Katalog** | `GET` | `/api/products` | Authenticated | Daftar layanan cuci / produk |
| | `GET` | `/api/categories` | Authenticated | Daftar kategori cucian |
| **Kasir (POS)** | `GET` | `/api/customers/lookup` | `admin`, `kasir` | Pencarian data pelanggan cepat |
| | `POST` | `/api/pos/checkout` | `admin`, `kasir` | Transaksi pembayaran & pembuatan order |
| **Antrean** | `GET` | `/api/queue` | `admin`, `kasir` | Monitoring antrean cucian aktif |
| | `PATCH` | `/api/orders/{id}/status`| `admin`, `kasir` | Update progres pengerjaan cucian |
| **Kurir** | `GET` | `/api/courier/dashboard`| `admin`, `kurir` | Ringkasan tugas kurir |
| | `GET` | `/api/courier/available`| `admin`, `kurir` | Daftar cucian siap diantar |
| | `POST` | `/api/courier/claim/{id}`| `admin`, `kurir`| Kurir mengambil penugasan antar |
| | `POST` | `/api/courier/deliver/{id}`| `admin`, `kurir`| Konfirmasi cucian selesai diantar |
| **Admin** | `GET` | `/api/admin/dashboard` | `admin` | Statistik omzet & performa toko |
| | `POST` | `/api/admin/users` | `admin` | Manajemen akun staf/karyawan |
| | `POST` | `/api/admin/products` | `admin` | Tambah menu/layanan laundry baru |

---

## ⚙️ Panduan Menjalankan Proyek

1. **Clone & Masuk ke Folder Proyek**:
   ```bash
   git clone <repository-url>
   cd Cuci_Kasir
   ```

2. **Install Dependensi Composer**:
   ```bash
   composer install
   ```

3. **Salin File Environment**:
   ```bash
   cp .env.example .env
   php artisan key:generate
   php artisan jwt:secret
   ```

4. **Konfigurasi Database & Jalankan Migrasi**:
   Sesuaikan kredensial database di file `.env`, lalu jalankan:
   ```bash
   php artisan migrate --seed
   ```

5. **Jalankan Pengujian (Testing)**:
   ```bash
   php artisan test
   ```

6. **Jalankan Server Lokal**:
   ```bash
   php artisan serve
   ```
