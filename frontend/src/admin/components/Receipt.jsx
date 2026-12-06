// Panel "Pratinjau Tampilan Struk" + pop up struk hasil cetak: TEMPLATE KOSONG.
// Semua label dan garis tetap ada, tetapi nilainya (nama toko, nomor nota, pelanggan, harga, dll.) dibiarkan kosong.
import { Printer, ReceiptText, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Modal, ShopLogo } from './ui.jsx'

const Dash = () => <div className="my-[15px] border-t border-dashed border-slate-200" />
const Row = ({ k, py = 'py-[4.5px]' }) => (
  <div className={'flex justify-between gap-4 ' + py + ' text-[11px] leading-[13px]'}>
    <span className="text-slate-400">{k}</span>
    <span className="min-h-[13px] text-right text-slate-800" />
  </div>
)

/** Baris label struk hasil cetak (ukuran lebih besar dari pratinjau); nilainya kosong. */
const PRow = ({ k }) => (
  <div className="flex justify-between gap-4 py-[3px] text-[13px] leading-5">
    <span className="text-slate-700">{k}</span>
    <span className="min-h-5 text-right text-slate-800" />
  </div>
)
const PDash = () => <div className="my-3 border-t border-dashed border-slate-300" />

/**
 * Pop up struk hasil cetak: muncul SETELAH dialog cetak browser ditutup (lihat tombol Uji Cetak).
 * Tutup dengan tombol X di kanan atas (atau klik area gelap / tekan Esc). Tombol "Cetak Nota" mencetak isi pop up ini.
 */
function PrintedReceipt({ open, onClose }) {
  // Tandai <html> saat pop up terbuka, supaya CSS cetak hanya mencetak isi pop up, bukan panel pratinjau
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
          <img src={import.meta.env.BASE_URL + 'logo.png'} alt="Logo toko" className="h-[58px] w-auto object-contain" />
          <p id="printed-title" className="mt-3 min-h-[21px] text-[14px] font-bold uppercase tracking-[0.18em] text-slate-900" />
          <p className="mt-1 min-h-5 text-[13px] text-slate-800" />
          <p className="min-h-5 text-[13px] text-slate-800">Telp:</p>
        </div>
        <PDash />
        <PRow k="No. Nota:" />
        <PRow k="Tgl/Jam:" />
        <PRow k="Kasir:" />
        <PRow k="Pelanggan:" />
        <PRow k="WhatsApp:" />
        <PRow k="Serah-Terima:" />
        <PRow k="Layanan:" />
        <PRow k="Parfum:" />
        <PDash />
        <div className="flex min-h-5 justify-between text-[13px] font-bold text-slate-900">
          <span />
          <span />
        </div>
        <p className="mt-0.5 min-h-5 text-[12.5px] text-slate-500" />
        <PDash />
        <PRow k="Subtotal Layanan:" />
        <PRow k="Biaya Layanan Express:" />
        <PRow k="Biaya Kurir Antar:" />
        <PRow k="Diskon:" />
        <div className="my-2 flex min-h-[40px] justify-between rounded-md bg-indigo-50 px-2 py-2.5 text-[13px] font-bold text-slate-900">
          <span>TOTAL TAGIHAN:</span>
          <span />
        </div>
        <PRow k="Metode Pembayaran:" />
        <PRow k="Nominal Dibayar:" />
        <PRow k="Kembalian:" />
        <div className="mt-3 rounded-lg bg-indigo-50 px-3 py-3 text-center">
          <p className="text-[11.5px] tracking-wide text-indigo-700">ESTIMASI SIAP AMBIL / KIRIM:</p>
          <p className="mt-1 min-h-5 text-[13px] text-slate-900" />
        </div>
        <p className="mt-4 text-[13px] text-slate-700">Catatan Khusus:</p>
        <p className="min-h-5 text-[13px] text-slate-700" />
        <p className="mt-2 text-center text-[12px] text-slate-400">Powered by KasirCuci</p>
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

  return (
    <>
      <aside className="card receipt-print px-[21px] pb-[21px] pt-[19px]">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-[12px]">
          <ReceiptText size={16} className="text-indigo-600" />
          <h2 className="text-[12px] font-bold text-slate-900">Pratinjau Tampilan Struk</h2>
        </div>

        <div className="mt-[13px] rounded-[20px] border border-slate-200 bg-white px-[25px] pb-[22px] pt-[24px] font-mono">
          <div className="flex flex-col items-center text-center">
            <img
              src={import.meta.env.BASE_URL + 'logo.png'}
              alt="KasirCuci"
              className="h-[48px] w-auto object-contain"
            />
            <p className="mt-[5px] min-h-[21px] text-[14px] font-bold uppercase tracking-wide text-slate-900" />
            <p className="mt-[5px] min-h-[14px] max-w-[262px] text-[11px] leading-[14px] text-slate-400" />
            <p className="mt-[5px] text-[11px] text-slate-400">WA CS:</p>
          </div>

          <Dash />
          <Row k="No. Nota:" />
          <Row k="Tgl/Jam:" />
          <Row k="Kasir:" />
          <Row k="Pelanggan:" />
          <Row k="WhatsApp:" />
          <Row k="Serah-Terima:" />
          <Row k="Layanan:" />
          <Row k="Parfum:" />
          <Dash />

          <div className="flex min-h-[13px] justify-between gap-3 text-[11px] font-bold text-slate-900">
            <span />
            <span />
          </div>
          <p className="mt-1 min-h-[13px] text-[11px] text-slate-400" />
          <Dash />

          <Row k="Subtotal Layanan:" py="py-[5.5px]" />
          <Row k="Biaya Layanan Express:" py="py-[5.5px]" />
          <Row k="Biaya Kurir Antar:" py="py-[5.5px]" />
          <Row k="Diskon:" py="py-[5.5px]" />

          <div className="my-[10px] flex min-h-[41px] items-center justify-between rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-[11px] text-[11px] font-bold text-indigo-700">
            <span>TOTAL TAGIHAN:</span>
            <span className="text-[13px]" />
          </div>

          <Row k="Metode Pembayaran:" />
          <Row k="Nominal Dibayar:" />
          <Row k="Kembalian:" />

          <div className="mt-[14px] rounded-xl border border-slate-200 bg-slate-50/60 px-3 pb-2.5 pt-2.5 text-center">
            <p className="text-[9.5px] font-bold tracking-wide text-indigo-600">ESTIMASI SIAP AMBIL / KIRIM:</p>
            <p className="mt-1 min-h-[13px] text-[11px] text-slate-400" />
          </div>
          <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-3">
            <p className="text-[11px] font-bold text-slate-900">Catatan Khusus:</p>
            <p className="mt-1 min-h-[13px] text-[11px] text-slate-400" />
          </div>

          <p className="mt-[18px] text-center text-[9.5px] text-slate-400">Powered by KasirCuci</p>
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
