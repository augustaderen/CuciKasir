
import { rp, fmtDate } from './money'

// ==========================================
// MEMBUAT GAMBAR NOTA TRANSAKSI
// ==========================================

export async function receiptImageFile(order) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')

  if (!ctx) {
    throw new Error(
      'Browser tidak mendukung pembuatan gambar nota.'
    )
  }

  // Isi nota
  const lines = [
    order.outlet.name.toUpperCase(),
    order.outlet.address,
    `Telp: ${order.outlet.phone}`,

    '--------------------------------',

    `NOTA: ${order.invoice}`,
    `Tanggal: ${fmtDate(order.createdAt)}`,
    `Kasir: ${order.cashier}`,
    `Pelanggan: ${order.customer.name}`,

    '--------------------------------',

    ...order.items.flatMap(i => [
      `${i.name} - ${i.qty} ${i.unit}`,
      `  ${rp(i.qty * i.price)}`
    ]),

    '--------------------------------',

    `TOTAL: ${rp(order.totals.total)}`,

    `BAYAR: ${
      order.payment.status === 'lunas'
        ? 'LUNAS'
        : 'BELUM LUNAS'
    }`,

    'Terima kasih telah menggunakan CuciKasir'
  ]

  // Ukuran gambar
  canvas.width = 650
  canvas.height = Math.max(
    550,
    lines.length * 38 + 64
  )

  // Background putih
  ctx.fillStyle = '#ffffff'

  ctx.fillRect(
    0,
    0,
    canvas.width,
    canvas.height
  )

  // Warna dan font
  ctx.fillStyle = '#111827'
  ctx.font = '21px monospace'

  // Menggambar teks nota
  lines.forEach((line, i) => {
    ctx.fillText(
      String(line).slice(0, 46),
      25,
      45 + i * 38
    )
  })

  // Mengubah canvas menjadi gambar PNG
  const blob = await new Promise(resolve =>
    canvas.toBlob(resolve, 'image/png')
  )

  if (!blob) {
    throw new Error('Gagal membuat gambar nota.')
  }

  return new File(
    [blob],
    `nota-${order.invoice}.png`,
    { type: 'image/png' }
  )
}

// ==========================================
// MEMBAGIKAN GAMBAR NOTA
// ==========================================

export async function shareReceiptImage(order) {
  const file = await receiptImageFile(order)

  // Jika browser mendukung Web Share API,
  // buka pilihan aplikasi untuk berbagi.

  if (
    navigator.canShare?.({ files: [file] }) &&
    navigator.share
  ) {
    await navigator.share({
      files: [file],
      title: `Nota ${order.invoice}`,
      text: `Nota transaksi ${order.invoice}`
    })

    return (
      'Lembar berbagi telah dibuka. ' +
      'Pastikan WhatsApp dipilih dan pesan dikirim sendiri.'
    )
  }

  // Fallback untuk browser desktop:
  // Download gambar nota.

  const url = URL.createObjectURL(file)

  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()

  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 10000)

  return (
    'Gambar nota diunduh. ' +
    'Lampirkan secara manual di WhatsApp pelanggan.'
  )
}
