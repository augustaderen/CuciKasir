
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Search,
  Clock,
  MessageCircle,
  Printer,
  Pencil,
  Copy,
  Send
} from 'lucide-react'

import { useApp } from '../context/AppContext'
import { fmtRel, sameDay } from '../utils/money'
import { STATUSES } from '../mocks/data'
import { StatusBadge } from '../components/Badge'
import {
  waLink,
  buildCourierMessage,
  buildCourierGroupMessage
} from '../utils/whatsapp'

import Receipt from '../components/Receipt'
import Modal from '../components/Modal'

const GREEN = 'bg-emerald-600 hover:bg-emerald-700'
const fmtQty = (value) => String(value).replace('.', ',')

export default function Queue() {
  // ==========================================
  // CONTEXT DAN NAVIGASI
  // ==========================================

  const {
    orders,
    setStatus,
    canMove,
    canCancel
  } = useApp()

  const navigate = useNavigate()
  const location = useLocation()
  const cashierBase = location.pathname.replace(/\/antrean\/?$/, '') || '/'
  const deliveryPath = `${cashierBase === '/' ? '' : cashierBase}/pengantaran`

  // ==========================================
  // STATE
  // ==========================================

  const [st, setSt] = useState('all')
  const [q, setQ] = useState('')
  const [cancel, setCancel] = useState(null)
  const [print, setPrint] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [notice, setNotice] = useState('')

  const groupUrl = import.meta.env.VITE_COURIER_GROUP_URL || 'https://chat.whatsapp.com/CEBJbW3mijx96zGKsyXeVO' || ''

  // ==========================================
  // DATA ANTREAN
  // ==========================================

  const live = orders.filter(
    (order) => order.status !== 'batal'
  )

  const count = (status) =>
    live.filter((order) => order.status === status).length

  const today = live.filter(
    (order) =>
      ['masuk', 'proses', 'siap'].includes(order.status) &&
      sameDay(order.eta, Date.now())
  ).length

  const TABS = [
    ['all', 'Semua'],
    ...['masuk', 'proses', 'siap', 'selesai', 'batal'].map(
      (key) => [key, STATUSES[key]]
    )
  ]

  const base = st === 'all'
    ? orders.filter((order) => order.status !== 'batal')
    : orders.filter((order) => order.status === st)

  const rows = base.filter((order) => {
    const text =
      `${order.invoice} ${order.customer?.name || ''}`.toLowerCase()

    return !q || text.includes(q.toLowerCase())
  })

  // ==========================================
  // REVISI 5 - EDIT PESANAN
  // ==========================================

  const handleEditPesanan = (order) => {
    if (order.status !== 'masuk') {
      setNotice(
        'Pesanan hanya dapat diedit saat masih Antrean Masuk.'
      )
      return
    }

    // Arahkan ke form Transaksi Baru dalam area Kasir yang sama.
    if (order.id == null) {
      setNotice('ID pesanan tidak tersedia. Silakan segarkan halaman.')
      return
    }

    navigate({
      pathname: cashierBase,
      search: `?edit=${encodeURIComponent(order.id)}`
    }, {
      state: { editOrderId: order.id }
    })
  }

// ==========================================
// TUGASKAN KURIR — WHATSAPP GRUP
// ==========================================

const handleTugaskanKurir = async (order) => {
  if (busyId) return

  if (order.delivery !== 'kurir') {
    setNotice('Pesanan ini bukan layanan Antar Kurir.')
    return
  }

  if (!['proses', 'siap'].includes(order.status)) {
    setNotice('Pesanan belum siap untuk pengantaran.')
    return
  }

  const groupUrl = import.meta.env.VITE_COURIER_GROUP_URL || 'https://chat.whatsapp.com/CEBJbW3mijx96zGKsyXeVO'

  if (!groupUrl?.startsWith('https://chat.whatsapp.com/')) {
    setNotice('Link grup WhatsApp kurir belum dikonfigurasi.')
    return
  }

  if (order.status === 'proses' && !canMove(order, 'siap')) {
    setNotice('Pesanan belum dapat diubah menjadi siap diantar.')
    return
  }

  const message = buildCourierGroupMessage({
    ...order,
    status: 'siap'
  })

  // Buka grup langsung dari interaksi klik,
  // sebelum menjalankan operasi asynchronous.
  window.open(groupUrl, '_blank', 'noopener,noreferrer')

  setBusyId(order.id)
  setNotice('')

  try {
    let copied = false

    try {
      await navigator.clipboard.writeText(message)
      copied = true
    } catch (error) {
      console.warn('Gagal menyalin template:', error)
    }

    if (order.status === 'proses') {
      await setStatus(order, 'siap')
    }

    setNotice(
      copied
        ? 'Grup WhatsApp dibuka. Template sudah disalin; tekan Ctrl + V lalu Kirim.'
        : 'Grup WhatsApp dibuka, tetapi template gagal disalin. Periksa izin clipboard browser.'
    )
  } catch (error) {
    setNotice(
      'Gagal memperbarui status pesanan: ' + error.message
    )
  } finally {
    setBusyId(null)
  }
}


  // ==========================================
  // TOMBOL UTAMA SETIAP PESANAN
  // ==========================================

  const primary = (order) => {
    const kurir = order.delivery === 'kurir'

    if (
      order.status === 'masuk' &&
      canMove(order, 'proses')
    ) {
      return {
        label: 'Proses',
        run: () => setStatus(order, 'proses')
      }
    }

    if (
      order.status === 'proses' &&
      canMove(order, 'siap')
    ) {
      return kurir
        ? {
            label: 'Tugaskan Kurir',
            run: () => handleTugaskanKurir(order)
          }
        : {
            label: 'Siap Ambil',
            cls: GREEN,
            run: () => setStatus(order, 'siap')
          }
    }

    if (order.status === 'siap') {
      if (kurir) {
        return {
          label: order.dispatch?.status === 'dikirim'
            ? 'Pantau Kurir'
            : 'Tugaskan Kurir',
          run: () => {
            if (order.dispatch?.status === 'dikirim') {
              // Tidak mengarah ke root aplikasi.
              navigate(deliveryPath)
            } else {
              handleTugaskanKurir(order)
            }
          }
        }
      }

      if (canMove(order, 'selesai')) {
        return {
          label: 'Tandai Selesai',
          cls: GREEN,
          run: () => setStatus(order, 'selesai')
        }
      }
    }

    return null
  }

  // ==========================================
  // INFORMASI STATUS PESANAN
  // ==========================================

  const urgent = (order) =>
    ['masuk', 'proses'].includes(order.status) &&
    order.speed?.fee > 0

  const timeLine = (order) => {
    if (urgent(order)) {
      return `Deadline: ${fmtRel(order.eta)} (Prioritas)`
    }

    if (order.delivery === 'kurir') {
      return `Antar Kurir • Estimasi Siap: ${fmtRel(order.eta)}`
    }

    return `Estimasi Selesai: ${fmtRel(order.eta)}`
  }

  const printNow = (order) => {
    setPrint(order)
    setTimeout(() => window.print(), 150)
  }

  // ==========================================
  // KOMPONEN STATISTIK
  // ==========================================

  const Stat = ({ label, value, unit }) => (
    <div className="card">
      <div className="text-[11px] font-semibold text-slate-500">
        {label}
      </div>

      <div className="text-xl font-bold">
        {value}
        <span className="ml-1 text-xs font-normal text-slate-500">
          {unit}
        </span>
      </div>
    </div>
  )

  // ==========================================
  // TAMPILAN HALAMAN ANTREAN
  // ==========================================

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-bold text-lg">
          Antrean & Tracking Proses Cucian
        </h1>

        <p className="text-sm text-slate-500">
          Pantau status pengerjaan dan perbarui progres cucian
        </p>
      </div>

      {/* STATISTIK ANTREAN */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat
          label="DITERIMA / MASUK"
          value={count('masuk')}
          unit="Nota"
        />

        <Stat
          label="SEDANG DICUCI / SETRIKA"
          value={count('proses')}
          unit="Nota"
        />

        <Stat
          label="SIAP DIAMBIL / DIANTAR"
          value={count('siap')}
          unit="Nota"
        />

        <Stat
          label="DEADLINE HARI INI"
          value={today}
          unit="Perlu Prioritas"
        />
      </div>

      {/* FILTER DAN PENCARIAN */}
      <div className="card !p-2 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {TABS.map(([value, label]) => (
            <button
              key={value}
              onClick={() => setSt(value)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                st === value
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative ml-auto w-full sm:w-64">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            className="inp !py-1.5 pl-8 text-xs"
            placeholder="Cari nota atau nama pelanggan..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      {/* NOTIFIKASI */}
      {notice && (
        <div
          role="status"
          className="flex justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-800"
        >
          <span>{notice}</span>

          <button
            onClick={() => setNotice('')}
            aria-label="Tutup notifikasi"
          >
            ×
          </button>
        </div>
      )}

      {/* DAFTAR PESANAN */}
      <div className="space-y-3">
        {rows.map((order) => {
          const action = primary(order)

          return (
            <div
              key={order.id}
              className="card !p-3 !rounded-2xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-indigo-600">
                      #{order.invoice}
                    </span>

                    <span className="text-slate-300">•</span>

                    <b className="text-sm">
                      {order.customer?.name}
                    </b>

                    <StatusBadge s={order.status} />
                  </div>

                  <div
                    className={`mt-1 flex flex-wrap items-center gap-1.5 text-xs ${
                      urgent(order)
                        ? 'text-amber-600'
                        : 'text-slate-500'
                    }`}
                  >
                    <Clock size={13} />

                    <span>{timeLine(order)}</span>

                    <span>
                      • {order.items?.map((item) => (
                        `${item.name} (${fmtQty(item.qty)} ${item.unit})`
                      )).join(' • ')}
                    </span>
                  </div>
                </div>

                {/* TOMBOL AKSI */}
                <div className="flex items-center gap-2">
                  {action && (
                    <button
                      className={`btn ${action.cls || ''}`}
                      disabled={busyId === order.id}
                      onClick={action.run}
                    >
                      {busyId === order.id
                        ? 'Memproses...'
                        : action.label}
                    </button>
                  )}

                  <a
                    href={waLink(order)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Kirim WhatsApp ke pelanggan"
                    title="WhatsApp pelanggan"
                    className="w-9 h-9 grid place-items-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                  >
                    <MessageCircle size={16} />
                  </a>

                  <button
                    className="icon-btn"
                    aria-label="Cetak nota"
                    title="Cetak nota"
                    onClick={() => printNow(order)}
                  >
                    <Printer size={16} />
                  </button>
                </div>
              </div>

              {/* EDIT DAN BATALKAN */}
              {(order.status === 'masuk' || canCancel(order)) && (
                <div className="border-t border-slate-100 mt-2.5 pt-2.5 flex flex-wrap gap-2">
                  {order.status === 'masuk' && (
                    <button
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      onClick={() => handleEditPesanan(order)}
                    >
                      <Pencil size={12} />
                      Edit Pesanan
                    </button>
                  )}

                  {canCancel(order) && (
                    <button
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100"
                      onClick={() => setCancel(order)}
                    >
                      Batalkan
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}

        {!rows.length && (
          <div className="card text-center text-slate-400 py-10">
            Tidak ada pesanan pada filter ini.
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500">
        Menampilkan {rows.length} dari {base.length} pesanan.
        Status pesanan terpisah dari status pembayaran.
      </p>

      {/* =====================================
          MODAL PEMBATALAN
      ===================================== */}
      {cancel && (
        <Modal
          title="Batalkan pesanan?"
          onClose={() => setCancel(null)}
        >
          <p className="text-sm text-slate-500">
            Nota #{cancel.invoice} atas nama
            {' '}{cancel.customer?.name} akan dibatalkan.
          </p>

          <div className="flex justify-end gap-2 mt-4">
            <button
              className="btn2"
              onClick={() => setCancel(null)}
            >
              Tidak
            </button>

            <button
              className="btn bg-red-600 hover:bg-red-700"
              onClick={async () => {
                try {
                  await setStatus(cancel, 'batal')
                  setCancel(null)
                } catch (error) {
                  setNotice(error.message)
                }
              }}
            >
              Ya, Batalkan
            </button>
          </div>
        </Modal>
      )}

      {/* =====================================
          MODAL CETAK NOTA
      ===================================== */}
      {print && (
        <Modal
          title={`Nota #${print.invoice}`}
          wide
          onClose={() => setPrint(null)}
        >
          <Receipt order={print} printable />

          <div className="mt-3">
            <button
              className="btn w-full"
              onClick={() => window.print()}
            >
              Cetak Nota
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
