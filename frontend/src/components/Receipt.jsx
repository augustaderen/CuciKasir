import { FileText } from 'lucide-react'
import { rp, fmtDate } from '../utils/money'
import { LOGO } from '../utils/brand'
<img src="/logo.png" alt="KasirCuci" style={{ width: 56, height: 56, objectFit: 'contain', margin: '0 auto 8px', display: 'block' }} />

const Row = ({ a, b, bold }) => (
  <div className={`flex justify-between gap-2 ${bold ? 'font-bold' : ''}`}>
    <span>{a}</span>
    <span className="text-right">{b}</span>
  </div>
)

const payLabel = (p, o) =>
  `${p.status === 'lunas' ? 'LUNAS' : 'BELUM LUNAS'} / ${
    p.method === 'nanti'
      ? (o.delivery === 'kurir' ? 'COD' : 'BAYAR NANTI')
      : ({ tunai: 'TUNAI', qris: 'QRIS' })[p.method]
  }`

const Hr = () => (
  <div className="border-t border-dashed border-slate-400 my-2" />
)

// Logo di bagian atas nota: pakai logo outlet; jika outlet belum punya logo, pakai logo KasirCuci.
const Logo = ({ outlet, className = 'h-12 w-auto max-w-28' }) => (
  <img
    src={outlet?.logo || LOGO}
    alt={`Logo ${outlet?.name || 'KasirCuci'}`}
    className={`${className} object-contain mx-auto mb-1`}
    onError={(e) => { const el = e.currentTarget; if (!el.dataset.fb) { el.dataset.fb = '1'; el.src = LOGO } }}
  />
)

// Nota memakai snapshot outlet & harga milik transaksi.
export default function Receipt({ order, printable }) {
  if (!order || !order.items?.length) {
    return (
      <div className={`receipt bg-white rounded-xl border border-slate-100 p-4 text-center ${printable ? 'print-area' : ''}`}>
        <Logo outlet={order?.outlet} />

        <div className="font-bold tracking-widest">
          {order?.outlet?.name?.toUpperCase()}
        </div>

        <div className="text-slate-500">
          {order?.outlet?.address} • Telp: {order?.outlet?.phone}
        </div>
        {order?.cashier && <div className="text-slate-400 text-[10px]">Kasir: {order.cashier}</div>}

        <Hr />

        <div className="py-8 text-slate-400 flex flex-col items-center gap-2">
          <span className="w-10 h-10 grid place-items-center rounded-xl bg-slate-100 text-slate-400"><FileText size={20} /></span>
          <b className="text-slate-600 text-xs">Belum Ada Transaksi</b>
          <span>Struk akan otomatis terisi saat item dimasukkan ke keranjang</span>
        </div>
      </div>
    )
  }

  const { outlet: o, totals: t, payment: p } = order

  return (
    <div className={`receipt bg-white rounded-xl border border-slate-100 p-4 ${printable ? 'print-area' : ''}`}>

      <div className="text-center">
        <Logo outlet={o} />

        <div className="font-bold tracking-widest">
          {o.name.toUpperCase()}
        </div>
        <div>{o.address}</div>
        <div>Telp: {o.phone}</div>
      </div>

      <Hr />

      <Row a="No. Nota:" b={order.invoice || '(draft)'} />
      <Row a="Tgl/Jam:" b={fmtDate(order.createdAt)} />
      <Row a="Kasir:" b={order.cashier} />
      <Row a="Pelanggan:" b={order.customer.name || '-'} />
      <Row
        a="WhatsApp:"
        b={order.customer.phone ? '+62 ' + order.customer.phone : '-'}
      />

      <Row
        a="Serah-Terima:"
        b={order.delivery === 'kurir' ? 'Antar Kurir' : 'Ambil di Outlet'}
      />

      {order.delivery === 'kurir' && (
        <Row a="Alamat:" b={order.address || '-'} />
      )}

      {order.delivery === 'kurir' && order.location && (
        <Row
          a="Koordinat:"
          b={`${order.location.lat}, ${order.location.lng}`}
        />
      )}

      <Row a="Layanan:" b={order.speed?.name || '-'} />
      <Row a="Parfum:" b={order.perfume || '-'} />

      <Hr />

      {order.items.map(i => (
        <div key={i.key} className="mb-1">
          <Row
            a={`${i.name} (${i.type})`}
            b={rp(Math.round(i.price * i.qty))}
            bold
          />

          <div className="text-slate-500">
            {String(i.qty).replace('.', ',')} {i.unit} × {rp(i.price)}
          </div>
        </div>
      ))}

      <Hr />

      <Row a="Subtotal Layanan:" b={rp(t.subtotal)} />
      <Row a="Biaya Layanan Express:" b={'+' + rp(t.extra)} />
      <Row a="Biaya Kurir Antar:" b={'+' + rp(t.ship)} />
      <Row a="Diskon:" b={'-' + rp(t.disc)} />

      <div className="bg-indigo-50 rounded p-1 my-1">
        <Row a="TOTAL TAGIHAN:" b={rp(t.total)} bold />
      </div>

      <Row
        a="Metode Pembayaran:"
        b={({
          tunai: 'TUNAI',
          qris: 'QRIS',
          nanti: 'BAYAR NANTI'
        })[p.method]}
      />

      <Row a="Nominal Dibayar:" b={rp(p.paid)} />
      <Row a="Kembalian:" b={rp(p.change)} />

      <div className="bg-indigo-50 rounded p-2 my-2 text-center">
        <div className="text-[10px] text-indigo-700">
          ESTIMASI SIAP AMBIL / KIRIM:
        </div>

        <div>
          {order.eta ? fmtDate(order.eta) : '-'}
        </div>
      </div>

      <div className="text-slate-600">
        Catatan Khusus:
        <br />
        {order.note || '-'}
      </div>

      <div
        className={`text-center font-bold my-2 ${
          p.status === 'lunas' ? 'text-green-600' : 'text-red-600'
        }`}
      >
        [ {payLabel(p, order)} ]
      </div>

      <div className="text-center text-[10px] text-slate-400">
        Powered by KasirCuci
      </div>
    </div>
  )
}
