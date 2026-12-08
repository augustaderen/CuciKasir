// Tab 5 - Template Chat: 4 template WhatsApp otomatis. Klik chip variabel untuk menyisipkan {variabel} di posisi kursor.
import { MessageSquareText, CheckCircle2, RotateCcw, RefreshCw, Save } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useToast } from '../../components/ui.jsx'
import { useAdmin } from '../../store.jsx'
import { http } from '../../../services/http'
import { DEMO } from '../../../services'
import { useAuth } from '../../auth.jsx'

// Isi bawaan tiap template (dipakai juga untuk tombol "Reset Default")
const DEFAULTS = [
  {
    id: 1,
    title: 'Customer: Pesanan Diterima',
    sub: 'Kirim saat transaksi baru dibuat di kasir',
    tag: 'Kasir Baru',
    tagCls: 'bg-indigo-50 text-indigo-700 border border-indigo-100',
    vars: ['nama_pelanggan', 'no_nota', 'daftar_layanan', 'total_bayar', 'status_bayar', 'estimasi_selesai', 'nama_toko'],
    text: 'Halo Kak *{nama_pelanggan}* 👋, terima kasih\ntelah mempercayakan cucian di *{nama_toko}*.\n\nNo. Nota: *{no_nota}*\nLayanan: {daftar_layanan}\nTotal: *{total_bayar}* ({status_bayar})\nEstimasi Selesai: {estimasi_selesai}',
  },
  {
    id: 2,
    title: 'Customer: Cucian Selesai',
    sub: 'Kirim saat selesai diproses dapur & siap serah-terima',
    tag: 'Siap Kirim',
    tagCls: 'bg-emerald-50 text-emerald-700',
    vars: ['nama_pelanggan', 'no_nota', 'jenis_pengambilan', 'total_bayar', 'status_bayar', 'nama_kurir', 'nama_toko'],
    text: 'Halo Kak *{nama_pelanggan}* ✨, pesanan\nlaundry Anda dengan nota *{no_nota}* sudah\n*SELESAI*.\n\nMetode: *{jenis_pengambilan}*\nStatus Pembayaran: *{status_bayar}*\n({total_bayar})',
  },
  {
    id: 3,
    title: 'Grup Kurir: Info Tugas Masuk',
    sub: 'Format broadcast order siap antar ke grup WA kurir',
    tag: 'Grup Armada',
    tagCls: 'bg-orange-50 text-orange-600',
    vars: ['no_nota', 'nama_pelanggan', 'no_hp', 'alamat', 'link_maps', 'status_bayar', 'nominal_cod'],
    text: '📦 *ORDER SIAP ANTAR*\nNo. Nota: *{no_nota}*\nPelanggan: {nama_pelanggan} ({no_hp})\nAlamat: {alamat}\nMaps: {link_maps}\nPembayaran: *{status_bayar}* {nominal_cod}\n\nMohon info kurir yang siap mengambil paket',
  },
  {
    id: 4,
    title: 'Kurir: Penugasan Langsung',
    sub: "Tombol 'Salin Format' & dispatch di Pengantaran",
    tag: 'Direct WA',
    tagCls: 'bg-indigo-50 text-indigo-700',
    vars: ['nama_kurir', 'no_nota', 'nama_pelanggan', 'no_hp', 'alamat', 'link_maps', 'status_bayar', 'nominal_cod'],
    text: 'Halo *{nama_kurir}* 🛵, tolong bantu antar\npesanan berikut:\n\nNo. Nota: *{no_nota}*\nPenerima: *{nama_pelanggan}* ({no_hp})\nAlamat: {alamat}\nTitik Maps: {link_maps}\nTagihan: *{status_bayar}* {nominal_cod}',
  },
]

// Satu kartu template: chip variabel, kotak teks, hitung karakter, dan tombol reset
function Template({ t, text, setText, reset }) {
  const ref = useRef(null)
  const insert = (v) => {
    const el = ref.current
    const token = `{${v}}`
    if (!el) return setText(text + token)
    const a = el.selectionStart ?? text.length
    const b = el.selectionEnd ?? text.length
    setText(text.slice(0, a) + token + text.slice(b))
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(a + token.length, a + token.length)
    })
  }
  return (
    <div className="card px-5 pb-[18px] pt-[24px]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-indigo-600 text-[12px] font-bold text-white">{t.id}</span>
          <div>
            <h3 className="text-[12px] font-bold leading-tight text-slate-900">{t.title}</h3>
            <p className="mt-0.5 text-[11px] leading-[1.3] text-slate-500">{t.sub}</p>
          </div>
        </div>
        <span className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-[3px] text-center text-[10px] font-semibold leading-[1.35] ${t.tagCls}`}>{t.tag}</span>
      </div>
      <div className="mt-[18px] border-t border-slate-100 pt-[18px]">
        <p className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500">Sisipkan variabel (klik untuk pasang):</p>
        <div className="mt-2.5 flex max-w-[360px] flex-wrap gap-x-2.5 gap-y-[9px]">
          {t.vars.map((v) => (
            <button key={v} type="button" onClick={() => insert(v)} className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-[4px] font-mono text-[11.5px] text-slate-600 hover:border-indigo-300 hover:bg-indigo-50">
              {`{${v}}`}
            </button>
          ))}
        </div>
        <textarea
          ref={ref}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label={t.title}
          className="mt-3 h-[163px] w-full resize-none rounded-xl border border-slate-300 bg-slate-50 px-[13px] py-3 font-mono text-[12px] leading-[19.4px] text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
        />
      </div>
      <div className="mt-[22px] flex items-center justify-between border-t border-slate-100 pt-[16px] text-[11px] text-slate-500">
        <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 hover:text-indigo-700">
          <RotateCcw size={11} /> Reset Default
        </button>
        <span className="font-mono">~{text.length} karakter</span>
      </div>
    </div>
  )
}

// Menyimpan teks semua template dalam satu state (id -> teks) + catatan kaki nota (receipt_footer) ke DB
const WA_TPL_KEY = 'ck_wa_templates'

export default function ChatTab() {
  const { user } = useAuth()
  const { uiConfig, saveUiConfig } = useAdmin()
  const toast = useToast()
  const [texts, setTexts] = useState(() => {
    const base = Object.fromEntries(DEFAULTS.map((d) => [d.id, d.text]))
    try {
      const saved = JSON.parse(localStorage.getItem(WA_TPL_KEY) || 'null')
      return { ...base, ...(saved || {}), ...(uiConfig?.chat_templates || {}) }
    } catch {
      return { ...base, ...(uiConfig?.chat_templates || {}) }
    }
  })
  const [footer, setFooter] = useState('Klaim cucian maksimal 3 hari sejak nota diterbitkan dengan membawa struk fisik/digital ini.')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (uiConfig?.chat_templates) {
      setTexts((prev) => ({ ...prev, ...uiConfig.chat_templates }))
    }
  }, [uiConfig?.chat_templates])

  useEffect(() => {
    if (DEMO || !user) return
    http.get('/admin/settings').then(({ data }) => {
      if (data?.data?.receipt_footer != null) setFooter(data.data.receipt_footer)
      if (data?.data?.ui_config?.chat_templates) {
        setTexts((prev) => ({ ...prev, ...data.data.ui_config.chat_templates }))
      }
    }).catch(() => {})
  }, [user])

  const saveAll = async () => {
    if (saving) return
    setSaving(true)
    try {
      try { localStorage.setItem(WA_TPL_KEY, JSON.stringify(texts)) } catch { /* ignore */ }
      if (!DEMO && user) {
        await http.put('/admin/settings', {
          receipt_footer: footer.trim(),
          ui_config: { chat_templates: texts },
        })
      }
      await saveUiConfig({ chat_templates: texts })
      toast('Template chat & catatan kaki nota disimpan & tersinkron ke Kasir')
    } catch {
      toast('Gagal menyimpan ke database')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-[22px]">
      <div className="card flex items-center justify-between gap-4 px-[24px] py-[18px]">
        <div className="flex items-center gap-3.5">
          <span className="grid h-[38px] w-[38px] place-items-center rounded-xl bg-emerald-50 text-emerald-600">
            <MessageSquareText size={19} />
          </span>
          <div>
            <h2 className="text-[16px] font-bold leading-tight text-slate-900">Editor Template WhatsApp & Catatan Kaki Nota</h2>
            <p className="text-[12px] text-slate-500">Personalisasi format pesan notifikasi dan pesan catatan kaki pada nota transaksi PDF</p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-[6px] text-[12px] font-semibold text-emerald-700">
          <CheckCircle2 size={14} /> Notifikasi WA Aktif
        </span>
      </div>

      <div className="card px-[24px] py-[20px]">
        <label htmlFor="receipt-footer" className="text-[13px] font-bold text-slate-900">Catatan Kaki Nota PDF (Receipt Footer)</label>
        <p className="mt-0.5 text-[11.5px] text-slate-500">Tersimpan langsung di database (`outlet_settings.receipt_footer`) dan tercetak di bagian bawah nota transaksi.</p>
        <textarea
          id="receipt-footer"
          value={footer}
          onChange={(e) => setFooter(e.target.value)}
          rows={2}
          className="mt-2.5 w-full resize-none rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-[12.5px] text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      <div className="grid items-start gap-[22px] md:grid-cols-2">
        {DEFAULTS.map((t) => (
          <Template key={t.id} t={t} text={texts[t.id]} setText={(v) => setTexts({ ...texts, [t.id]: v })} reset={() => setTexts({ ...texts, [t.id]: t.text })} />
        ))}
      </div>

      <div className="card flex items-center justify-between gap-4 px-[24px] py-[16px]">
        <p className="flex items-center gap-3 text-[12px] text-slate-600">
          <RefreshCw size={14} className="text-indigo-600" /> Template & catatan kaki nota otomatis tersinkron ke database saat disimpan.
        </p>
        <button type="button" disabled={saving} onClick={saveAll} className="btn-primary h-[36px] gap-2 px-5 !text-[12px] disabled:opacity-60">
          <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
        </button>
      </div>
    </div>
  )
}
