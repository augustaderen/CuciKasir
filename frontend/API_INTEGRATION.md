# Integrasi API (DRAFT — belum kontrak final)
Path di `src/services/index.js` hanyalah placeholder dan HARUS dikonfirmasi dengan Deren.

## Kebutuhan
| Kebutuhan | Placeholder | Data |
|---|---|---|
| Login kasir kode unik | POST /auth/cashier-login | req `{code}` → `{token, cashier:{code,name}, outlet:{id,code,name,branch,address,phone,logo}}` |
| Katalog | GET /catalog | kiloan, satuan, speeds(fee,hours), perfumes, discounts, deliveryFee, permissions |
| Daftar pesanan | GET /orders | array pesanan (bentuk: lihat `mocks/data.js` SEED) |
| Buat transaksi | POST /transactions | customer, delivery, address, speedId, perfume, note, items[{serviceId,qty}], discountId, payment{method,paid} |
| Ubah status | PATCH /orders/:id | `{status}` |
| Pembayaran / QRIS | (belum ada) | QRIS saat ini hanya simulasi |

## Pertanyaan untuk backend
1. Format auth: token bearer, cookie httpOnly, refresh token? Masa berlaku sesi/shift?
2. Apakah harga, biaya express, ongkir, dan diskon dihitung ulang di server (disarankan; frontend hanya preview)?
3. Siapa yang membuat nomor nota & apakah formatnya `INV-YYYYMMDD-NNN` per outlet?
4. Aturan transisi status & hak akses kasir; apakah pembatalan butuh alasan/audit?
5. Endpoint pelunasan untuk "bayar nanti"; integrasi payment gateway QRIS (webhook/polling)?
6. Ongkir: tarif tetap atau per jarak? Apakah ada peta/geocoding untuk titik antar?
7. Pagination/filter server-side untuk riwayat & antrean.
8. Logo outlet: URL atau base64?

## Tambahan revisi 1 (juga draft)
- Data harus difilter backend berdasarkan outlet dari token/sesi, bukan dari parameter klien.
- Nomor nota final dihasilkan backend; frontend mengirim `invoice: null`.
- Order membawa `location:{lat,lng}|null` untuk antar kurir. Konfirmasi: format, dan apakah backend melakukan geocoding.
- Notifikasi WhatsApp: placeholder `POST /notifications/whatsapp {transactionId}`. Konfirmasi provider & template; token tidak boleh di frontend.
- QRIS: butuh endpoint buat/cek status pembayaran (waiting/success/failed/expired) + webhook; UI saat ini hanya simulasi.
