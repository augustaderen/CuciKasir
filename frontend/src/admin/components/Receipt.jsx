// Panel "Pratinjau Tampilan Struk" + pop up struk hasil cetak.
// Kosong sampai admin login dan nama toko terisi; setelah itu terisi dari store dan ikut berubah saat data diubah.
import { Printer, ReceiptText, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Modal } from './ui.jsx'
import { useAuth } from '../auth.jsx'
import { rupiah, useAdmin } from '../store.jsx'

const DEFAULT_LOGO = import.meta.env.BASE_URL + 'logo.png'

const EMPTY = {
  name: '', address: '', cs: '', nota: '', tgl: '', kasir: '', pelanggan: '', wa: '', serah: '',
  layanan: '', parfum: '', itemName: '', itemDesc: '', subtotal: '', express: '', kurir: '', diskon: '',
  total: '', metode: '', paid: '', change: '', ready: '', note: '', lunas: false,
}

/** Data struk: kosong sampai admin login dan nama toko terisi; setelah itu terisi dari store. */
function useReceiptData() {
  const { shop, outlets, kiloan } = useAdmin()
  const { user } = useAuth()
  const filled = Boolean(user && shop.name.trim())
  return useMemo(() => {
    const logo = shop.logo || DEFAULT_LOGO
    if (!filled) return { ...EMPTY, logo }

    const now = new Date()
    const pad = (n) => String(n).padStart(2, '0')
    const fmt = (d) => d.toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    const main = outlets.find((o) => o.main) ?? outlets[0]
    const outletLabel = main ? main.code.replace('OUTLET-', 'Outlet ') : ''
    const svc = kiloan[0]
    const kg = 1
    const total = svc ? svc.price * kg : 0
    const paid = total ? Math.ceil(total / 10000) * 10000 : 0
    return {
      logo,
      name: shop.name,
      address: [outletLabel, shop.address].filter(Boolean).join(' • '),
      cs: main?.wa ?? '',
      nota: `INV-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-001`,
      tgl: fmt(now),
      kasir: user.name,
      pelanggan: 'Pelanggan Contoh',
      wa: '0812-0000-0000',
      serah: 'Ambil di Outlet',
      layanan: svc ? svc.name : '-',
      parfum: '-',
      itemName: svc ? `${svc.name.split(' (')[0]} (Kiloan)` : '',
      itemDesc: svc ? `${kg.toLocaleString('id-ID', { minimumFractionDigits: 2 })} kg × ${rupiah(svc.price)}` : '',
      subtotal: rupiah(total),
      express: rupiah(0),
      kurir: rupiah(0),
      diskon: rupiah(0),
      total: rupiah(total),
      metode: 'Tunai',
      paid: rupiah(paid),
      change: rupiah(paid - total),
      ready: fmt(new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)),
      note: '-',
      lunas: true,
    }
  }, [filled, shop, outlets, kiloan, user])
}

const Dash = () => <div className="my-[15px] border-t border-dashed border-slate-200" />
const Row = ({ k, v, py = 'py-[4.5px]' }) => (
  <div className={'flex justify-between gap-4 ' + py + ' text-[11px] leading-[13px]'}>
    <span className="shrink-0 text-slate-400">{k}</span>
    <span className="min-h-[13px] break-words text-right text-slate-800">{v}</span>
  </div>
)

/** Baris label struk hasil cetak (ukuran lebih besar dari pratinjau). */
const PRow = ({ k, v }) => (
  <div className="flex justify-between gap-4 py-[3px] text-[13px] leading-5">
    <span className="shrink-0 text-slate-700">{k}</span>
    <span className="min-h-5 break-words text-right text-slate-800">{v}</span>
  </div>
)
const PDash = () => <div className="my-3 border-t border-dashed border-slate-300" />

/**
 * Pop up struk hasil cetak: muncul SETELAH dialog cetak browser ditutup (lihat tombol Uji Cetak).
 * Tutup dengan tombol X di kanan atas (atau klik area gelap / tekan Esc). Tombol "Cetak Nota" mencetak isi pop up ini.
 */
function PrintedReceipt({ open, onClose, d }) {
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
          <img src={d.logo} alt="Logo toko" className="h-[58px] w-auto object-contain" />
          <p id="printed-title" className="mt-3 min-h-[21px] text-[14px] font-bold uppercase tracking-[0.18em] text-slate-900">{d.name}</p>
          <p className="mt-1 min-h-5 text-[13px] text-slate-800">{d.address}</p>
          <p className="min-h-5 text-[13px] text-slate-800">Telp: {d.cs}</p>
        </div>
        <PDash />
        <PRow k="No. Nota:" v={d.nota} />
        <PRow k="Tgl/Jam:" v={d.tgl} />
        <PRow k="Kasir:" v={d.kasir} />
        <PRow k="Pelanggan:" v={d.pelanggan} />
        <PRow k="WhatsApp:" v={d.wa} />
        <PRow k="Serah-Terima:" v={d.serah} />
        <PRow k="Layanan:" v={d.layanan} />
        <PRow k="Parfum:" v={d.parfum} />
        <PDash />
        <div className="flex min-h-5 justify-between gap-3 text-[13px] font-bold text-slate-900">
          <span>{d.itemName}</span>
          <span className="shrink-0">{d.subtotal}</span>
        </div>
        <p className="mt-0.5 min-h-5 text-[12.5px] text-slate-500">{d.itemDesc}</p>
        <PDash />
        <PRow k="Subtotal Layanan:" v={d.subtotal} />
        <PRow k="Biaya Layanan Express:" v={d.express} />
        <PRow k="Biaya Kurir Antar:" v={d.kurir} />
        <PRow k="Diskon:" v={d.diskon} />
        <div className="my-2 flex min-h-[40px] justify-between rounded-md bg-indigo-50 px-2 py-2.5 text-[13px] font-bold text-slate-900">
          <span>TOTAL TAGIHAN:</span>
          <span>{d.total}</span>
        </div>
        <PRow k="Metode Pembayaran:" v={d.metode} />
        <PRow k="Nominal Dibayar:" v={d.paid} />
        <PRow k="Kembalian:" v={d.change} />
        <div className="mt-3 rounded-lg bg-indigo-50 px-3 py-3 text-center">
          <p className="text-[11.5px] tracking-wide text-indigo-700">ESTIMASI SIAP AMBIL / KIRIM:</p>
          <p className="mt-1 min-h-5 text-[13px] text-slate-900">{d.ready}</p>
        </div>
        <p className="mt-4 text-[13px] text-slate-700">Catatan Khusus:</p>
        <p className="min-h-5 text-[13px] text-slate-700">{d.note}</p>
        {d.lunas && (
          <p className="mt-3 text-center">
            <span className="inline-block rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1 text-[12px] font-bold tracking-widest text-emerald-700">[ LUNAS ]</span>
          </p>
        )}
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
  const d = useReceiptData()
  const [printed, setPrinted] = useState(false)
  // Uji Cetak: buka dialog cetak browser; begitu ditutup (dicetak / dibatalkan) event "afterprint" muncul -> tampilkan pop up struk
  const testPrint = () => {
    window.addEventListener('afterprint', () => setPrinted(true), { once: true })
    window.print()
  }

  return (
    <>
      {/* lebar dikunci (max-w-[467px]) supaya nota selalu sama di semua tab, termasuk Kasir & Kurir */}
      <aside className="card receipt-print mx-auto w-full min-w-0 max-w-[467px] px-[21px] pb-[21px] pt-[19px]">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-[12px]">
          <ReceiptText size={16} className="text-indigo-600" />
          <h2 className="text-[12px] font-bold text-slate-900">Pratinjau Tampilan Struk</h2>
        </div>

        <div className="mt-[13px] rounded-[20px] border border-slate-200 bg-white px-[25px] pb-[22px] pt-[24px] font-mono">
          <div className="flex flex-col items-center text-center">
            <img src={d.logo} alt="Logo toko" className="h-[48px] w-auto object-contain" />
            <p className="mt-[5px] min-h-[21px] text-[14px] font-bold uppercase tracking-wide text-slate-900">{d.name}</p>
            <p className="mt-[5px] min-h-[14px] max-w-[262px] text-[11px] leading-[14px] text-slate-400">{d.address}</p>
            <p className="mt-[5px] text-[11px] text-slate-400">WA CS: {d.cs}</p>
          </div>

          <Dash />
          <Row k="No. Nota:" v={d.nota} />
          <Row k="Tgl/Jam:" v={d.tgl} />
          <Row k="Kasir:" v={d.kasir} />
          <Row k="Pelanggan:" v={d.pelanggan} />
          <Row k="WhatsApp:" v={d.wa} />
          <Row k="Serah-Terima:" v={d.serah} />
          <Row k="Layanan:" v={d.layanan} />
          <Row k="Parfum:" v={d.parfum} />
          <Dash />

          <div className="flex min-h-[13px] justify-between gap-3 text-[11px] font-bold text-slate-900">
            <span>{d.itemName}</span>
            <span className="shrink-0">{d.subtotal}</span>
          </div>
          <p className="mt-1 min-h-[13px] text-[11px] text-slate-400">{d.itemDesc}</p>
          <Dash />

          <Row k="Subtotal Layanan:" v={d.subtotal} py="py-[5.5px]" />
          <Row k="Biaya Layanan Express:" v={d.express} py="py-[5.5px]" />
          <Row k="Biaya Kurir Antar:" v={d.kurir} py="py-[5.5px]" />
          <Row k="Diskon:" v={d.diskon} py="py-[5.5px]" />

          <div className="my-[10px] flex min-h-[41px] items-center justify-between rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-[11px] text-[11px] font-bold text-indigo-700">
            <span>TOTAL TAGIHAN:</span>
            <span className="text-[13px]">{d.total}</span>
          </div>

          <Row k="Metode Pembayaran:" v={d.metode} />
          <Row k="Nominal Dibayar:" v={d.paid} />
          <Row k="Kembalian:" v={d.change} />

          <div className="mt-[14px] rounded-xl border border-slate-200 bg-slate-50/60 px-3 pb-2.5 pt-2.5 text-center">
            <p className="text-[9.5px] font-bold tracking-wide text-indigo-600">ESTIMASI SIAP AMBIL / KIRIM:</p>
            <p className="mt-1 min-h-[13px] text-[11px] text-slate-400">{d.ready}</p>
          </div>
          <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-3">
            <p className="text-[11px] font-bold text-slate-900">Catatan Khusus:</p>
            <p className="mt-1 min-h-[13px] text-[11px] text-slate-400">{d.note}</p>
          </div>

          {d.lunas && (
            <p className="mt-[14px] text-center">
              <span className="inline-block rounded-md border border-emerald-200 bg-emerald-50 px-3 py-[3px] text-[10.5px] font-bold tracking-widest text-emerald-700">[ LUNAS ]</span>
            </p>
          )}
          <p className="mt-[14px] text-center text-[9.5px] text-slate-400">Powered by KasirCuci</p>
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
      <PrintedReceipt open={printed} onClose={() => setPrinted(false)} d={d} />
    </>
  )
}