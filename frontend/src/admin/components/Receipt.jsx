// Panel "Pratinjau Tampilan Struk": isinya otomatis mengikuti nama toko, alamat, nomor CS, logo, dan harga kiloan dari store.
import { Printer, ReceiptText, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { rupiah, useAdmin } from '../store.jsx'
import { Modal, ShopLogo } from './ui.jsx'

const Dash = () => <div className="my-[15px] border-t border-dashed border-slate-200" />
const Row = ({ k, v, vCls = 'text-slate-800', py = 'py-[4.5px]' }) => (
  <div className={`flex justify-between gap-4 ${py} text-[11px] leading-[13px]`}>
    <span className="text-slate-400">{k}</span>
    <span className={`text-right ${vCls}`}>{v}</span>
  </div>
)

// Format tanggal/jam gaya struk: "15 Nov 2026, 15.18"
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const stamp = (d) => `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}, ${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`

/** Baris label-nilai di struk hasil cetak (ukuran lebih besar dari pratinjau). */
const PRow = ({ k, v, cls = 'text-slate-800' }) => (
  <div className="flex justify-between gap-4 py-[3px] text-[13px] leading-5">
    <span className="text-slate-700">{k}</span>
    <span className={`text-right ${cls}`}>{v}</span>
  </div>
)
const PDash = () => <div className="my-3 border-t border-dashed border-slate-300" />

/**
 * Pop up struk hasil cetak: muncul SETELAH dialog cetak browser ditutup (lihat tombol Uji Cetak).
 * Tutup dengan tombol X di kanan atas (atau klik area gelap / tekan Esc). Tombol "Cetak Nota" mencetak isi pop up ini.
 */
function PrintedReceipt({ open, onClose }) {
  const { shop, outlets, kiloan } = useAdmin()
  const first = kiloan[0]
  const price = first?.price ?? 0
  const qty = 2.5 // contoh berat cucian (kg)
  const total = Math.round(qty * price)
  const wa = (outlets.find((o) => o.main) ?? outlets[0])?.wa ?? '-'
  const now = new Date()
  const ready = new Date(now.getTime() + 7 * 3600 * 1000) // estimasi selesai +7 jam (contoh)
  // Tandai <html> saat pop up terbuka, supaya CSS cetak (index.css) hanya mencetak isi pop up, bukan panel pratinjau
  useEffect(() => {
    document.documentElement.classList.toggle('popup-open', open)
    return () => document.documentElement.classList.remove('popup-open')
  }, [open])
  return (
    <Modal open={open} onClose={onClose} width={520} labelledBy="printed-title" dim>
      {/* tombol close (X) kanan atas; tetap terlihat saat isi struk di-scroll */}
      <div className="no-print sticky top-0 z-10 h-0">
        <button type="button" onClick={onClose} aria-label="Tutup" className="absolute -right-[17px] -top-[17px] grid h-7 w-7 place-items-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800">
          <X size={15} />
        </button>
      </div>
      <div className="font-mono">
        <div className="flex flex-col items-center text-center">
          {/* logo toko unggahan; kalau belum ada, pakai logo CuciKasir */}
          <img src={shop.logo ?? `${import.meta.env.BASE_URL}logo.png`} alt="Logo toko" className="h-[58px] w-auto object-contain" />
          <p id="printed-title" className="mt-3 text-[14px] font-bold uppercase tracking-[0.18em] text-slate-900">{shop.name || 'Nama Toko'}</p>
          <p className="mt-1 text-[13px] text-slate-800">{shop.address || '-'}</p>
          <p className="text-[13px] text-slate-800">Telp: {wa}</p>
        </div>
        <PDash />
        <PRow k="No. Nota:" v="INV-20261115-001" />
        <PRow k="Tgl/Jam:" v={stamp(now)} />
        <PRow k="Kasir:" v="Rina Sari" />
        <PRow k="Pelanggan:" v="Budi Santoso" />
        <PRow k="WhatsApp:" v="+62 812-3456-7890" />
        <PRow k="Serah-Terima:" v="Ambil di Outlet" />
        <PRow k="Layanan:" v="Reguler (Standard - 3 Hari)" />
        <PRow k="Parfum:" v="Ocean Fresh" />
        <PDash />
        <div className="flex justify-between text-[13px] font-bold text-slate-900">
          <span>{first ? `${first.name.split(' (')[0]} (Kiloan)` : '-'}</span>
          <span>{rupiah(total)}</span>
        </div>
        <p className="mt-0.5 text-[12.5px] text-slate-500">2,5 kg × {rupiah(price)}</p>
        <PDash />
        <PRow k="Subtotal Layanan:" v={rupiah(total)} />
        <PRow k="Biaya Layanan Express:" v="+Rp 0" />
        <PRow k="Biaya Kurir Antar:" v="+Rp 0" />
        <PRow k="Diskon:" v="-Rp 0" />
        <div className="my-2 flex justify-between rounded-md bg-indigo-50 px-2 py-2.5 text-[13px] font-bold text-slate-900">
          <span>TOTAL TAGIHAN:</span>
          <span>{rupiah(total)}</span>
        </div>
        <PRow k="Metode Pembayaran:" v="TUNAI" />
        <PRow k="Nominal Dibayar:" v={rupiah(total)} />
        <PRow k="Kembalian:" v="Rp 0" />
        <div className="mt-3 rounded-lg bg-indigo-50 px-3 py-3 text-center">
          <p className="text-[11.5px] tracking-wide text-indigo-700">ESTIMASI SIAP AMBIL / KIRIM:</p>
          <p className="mt-1 text-[13px] text-slate-900">{stamp(ready)}</p>
        </div>
        <p className="mt-4 text-[13px] text-slate-700">Catatan Khusus:</p>
        <p className="text-[13px] text-slate-700">-</p>
        <p className="mt-4 text-center text-[13px] font-bold tracking-wide text-emerald-600">[ LUNAS / TUNAI ]</p>
        <p className="mt-2 text-center text-[12px] text-slate-400">Powered by CuciKasir</p>
      </div>
      {/* tombol Cetak Nota menempel di bawah pop up */}
      <div className="no-print sticky -bottom-6 -mx-6 -mb-6 mt-5 bg-white px-6 pb-6 pt-3">
        <button type="button" onClick={() => window.print()} className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 text-[15px] font-semibold text-white hover:bg-indigo-700">
          <Printer size={16} /> Cetak Nota
        </button>
      </div>
    </Modal>
  )
}

export default function Receipt() {
  const [printed, setPrinted] = useState(false)
  // Uji Cetak: buka dialog cetak browser; begitu ditutup (dicetak / dibatalkan) event "afterprint" muncul -> tampilkan pop up struk
  const testPrint = () => {
    window.addEventListener('afterprint', () => setPrinted(true), { once: true })
    window.print()
  }
  const { shop, outlets, kiloan } = useAdmin()
  const first = kiloan[0]
  const title = first ? `${first.name.split(' (')[0]} (Kiloan)` : '-'
  const price = first?.price ?? 0
  const wa = (outlets.find((o) => o.main) ?? outlets[0])?.wa ?? '-' // nomor CS cabang utama

  return (
    <>
      <aside className="card receipt-print px-[21px] pb-[21px] pt-[19px]">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-[12px]">
          <ReceiptText size={16} className="text-indigo-600" />
          <h2 className="text-[12px] font-bold text-slate-900">Pratinjau Tampilan Struk</h2>
        </div>

        <div className="mt-[13px] rounded-[20px] border border-slate-200 bg-white px-[25px] pb-[22px] pt-[24px] font-mono">
          <div className="flex flex-col items-center text-center">
            <span className="grid h-[44px] w-[44px] place-items-center rounded-xl border border-indigo-100 bg-indigo-50">
              <ShopLogo size={20} />
            </span>
            <p className="mt-[5px] text-[14px] font-bold uppercase tracking-wide text-slate-900">{shop.name || 'Nama Toko'}</p>
            <p className="mt-[5px] max-w-[262px] text-[11px] leading-[14px] text-slate-400">Outlet 01 • {shop.address || '-'}</p>
            <p className="mt-[5px] text-[11px] text-slate-400">
              WA CS: <span className="text-slate-700">{wa}</span>
            </p>
          </div>

          <Dash />
          <Row k="No. Nota:" v="LH-20250518-4921" vCls="font-bold text-slate-900" />
          <Row k="Tgl/Jam:" v="18/05/2026 18:26" />
          <Row k="Kasir:" v="Admin" />
          <Row k="Pelanggan:" v="-" />
          <Row k="WhatsApp:" v="-" />
          <Row k="Serah-Terima:" v="Ambil di Outlet (Self-Pickup)" />
          <Row k="Layanan:" v="-" />
          <Row k="Parfum:" v="-" />
          <Dash />

          <div className="flex justify-between gap-3 text-[11px] font-bold text-slate-900">
            <span>{title}</span>
            <span>{rupiah(price)}</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">1,00 kg × {rupiah(price)}</p>
          <Dash />

          <Row k="Subtotal Layanan:" v={rupiah(price)} vCls="font-bold text-slate-900" py="py-[5.5px]" />
          <Row k="Biaya Layanan Express:" v="+Rp 0" vCls="text-orange-500" py="py-[5.5px]" />
          <Row k="Biaya Kurir Antar:" v="+Rp 0" vCls="text-orange-500" py="py-[5.5px]" />
          <Row k="Diskon:" v="-Rp 0" vCls="text-emerald-600" py="py-[5.5px]" />

          <div className="my-[10px] flex items-center justify-between rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-[11px] text-[11px] font-bold text-indigo-700">
            <span>TOTAL TAGIHAN:</span>
            <span className="text-[13px]">{rupiah(price)}</span>
          </div>

          <Row k="Metode Pembayaran:" v="TUNAI" vCls="font-bold text-slate-900" />
          <Row k="Nominal Dibayar:" v={rupiah(price)} vCls="font-bold text-slate-900" />
          <Row k="Kembalian:" v="Rp 0" vCls="text-emerald-600" />

          <div className="mt-[14px] rounded-xl border border-slate-200 bg-slate-50/60 px-3 pb-2.5 pt-2.5 text-center">
            <p className="text-[9.5px] font-bold tracking-wide text-indigo-600">ESTIMASI SIAP AMBIL / KIRIM:</p>
            <p className="mt-1 text-[11px] text-slate-400">-</p>
          </div>
          <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-3">
            <p className="text-[11px] font-bold text-slate-900">Catatan Khusus:</p>
            <p className="mt-1 text-[11px] text-slate-400">-</p>
          </div>

          <div className="mt-[18px] flex justify-center">
            <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-[3px] text-[10px] font-bold text-emerald-600">[ LUNAS / TUNAI ]</span>
          </div>
          <p className="mt-2.5 text-center text-[9.5px] text-slate-400">Powered by CuciKasir</p>
        </div>

        <button
          type="button"
          onClick={testPrint}
          className="no-print mt-[14px] flex h-[34px] w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-100 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-200"
        >
          <Printer size={13} /> Uji Cetak
        </button>
      </aside>
      {/* pop up sengaja di luar <aside> supaya tidak ikut tersembunyi saat mencetak isinya */}
      <PrintedReceipt open={printed} onClose={() => setPrinted(false)} />
    </>
  )
}