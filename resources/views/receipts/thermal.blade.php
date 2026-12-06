<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Nota Transaksi - {{ $order->invoice_number }}</title>
    <style>
        @page {
            margin: 4mm 5mm;
            size: 80mm 200mm; /* Standar kertas kasir thermal POS */
        }
        body {
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            font-size: 9pt;
            line-height: 1.25;
            color: #111;
            margin: 0;
            padding: 0;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .bold { font-weight: bold; }
        .divider {
            border-top: 1px dashed #444;
            margin: 5px 0;
        }
        .header h1 {
            font-size: 13pt;
            margin: 0;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .header p {
            margin: 2px 0;
            font-size: 7.5pt;
            color: #333;
        }
        .meta-table, .item-table, .summary-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 8pt;
        }
        .meta-table td {
            padding: 1.5px 0;
            vertical-align: top;
        }
        .item-table th {
            text-align: left;
            border-bottom: 1px dashed #444;
            padding: 3px 0;
            font-size: 8pt;
        }
        .item-table td {
            padding: 3px 0;
            vertical-align: top;
        }
        .summary-table td {
            padding: 2px 0;
        }
        .badge {
            display: inline-block;
            padding: 1px 4px;
            font-size: 7pt;
            font-weight: bold;
            border: 1px solid #222;
            border-radius: 2px;
        }
        .footer {
            margin-top: 8px;
            text-align: center;
            font-size: 7pt;
            color: #444;
        }
    </style>
</head>
<body>
    <div class="header text-center">
        <h1>CAHAYA LAUNDRY</h1>
        <p>Jl. Surya Utama No. 45, Jebres, Surakarta</p>
        <p>WhatsApp: 0812-3456-7890 | Kasir Cuci POS</p>
    </div>

    <div class="divider"></div>

    <table class="meta-table">
        <tr>
            <td style="width: 32%;">No. Nota</td>
            <td style="width: 3%;">:</td>
            <td class="bold">{{ $order->invoice_number }}</td>
        </tr>
        <tr>
            <td>Tanggal Masuk</td>
            <td>:</td>
            <td>{{ \Carbon\Carbon::parse($order->created_at)->translatedFormat('d M Y, H:i') }}</td>
        </tr>
        <tr>
            <td>Estimasi Selesai</td>
            <td>:</td>
            <td class="bold">{{ \Carbon\Carbon::parse($order->deadline_at)->translatedFormat('d M Y, H:i') }}</td>
        </tr>
        <tr>
            <td>Kasir</td>
            <td>:</td>
            <td>{{ $order->user->name ?? 'Kasir' }}</td>
        </tr>
        <tr>
            <td>Pelanggan</td>
            <td>:</td>
            <td class="bold">{{ $order->customer_name }} ({{ $order->customer_phone }})</td>
        </tr>
        <tr>
            <td>Tipe Layanan</td>
            <td>:</td>
            <td>
                <span class="badge">{{ strtoupper($order->service_type) }}</span>
                @if($order->delivery_type === 'antar_jemput')
                    <span class="badge">ANTAR</span>
                @else
                    <span class="badge">AMBIL SENDIRI</span>
                @endif
            </td>
        </tr>
        @if($order->customer_address)
        <tr>
            <td>Alamat Antar</td>
            <td>:</td>
            <td>{{ $order->customer_address }}</td>
        </tr>
        @endif
    </table>

    <div class="divider"></div>

    <table class="item-table">
        <thead>
            <tr>
                <th style="width: 50%;">Item / Layanan</th>
                <th style="width: 20%;" class="text-right">Qty/Kg</th>
                <th style="width: 30%;" class="text-right">Subtotal</th>
            </tr>
        </thead>
        <tbody>
            @foreach($order->items as $item)
            <tr>
                <td>
                    <div class="bold">{{ $item->product->name ?? 'Layanan' }}</div>
                    <div style="font-size: 7pt; color: #555;">@ Rp {{ number_format($item->unit_price, 0, ',', '.') }}</div>
                    @if($item->item_notes)
                        <div style="font-size: 6.5pt; font-style: italic;">* {{ $item->item_notes }}</div>
                    @endif
                </td>
                <td class="text-right">
                    {{ rtrim(rtrim(number_format($item->quantity, 2, ',', '.'), '0'), ',') }} {{ $item->product->unit ?? 'kg' }}
                </td>
                <td class="text-right bold">
                    Rp {{ number_format($item->subtotal, 0, ',', '.') }}
                </td>
            </tr>
            @endforeach
        </tbody>
    </table>

    <div class="divider"></div>

    <table class="summary-table">
        <tr>
            <td>Subtotal Layanan</td>
            <td class="text-right">Rp {{ number_format($order->subtotal, 0, ',', '.') }}</td>
        </tr>
        @if($order->express_surcharge > 0)
        <tr>
            <td>Biaya Express</td>
            <td class="text-right">+ Rp {{ number_format($order->express_surcharge, 0, ',', '.') }}</td>
        </tr>
        @endif
        @if($order->delivery_fee > 0)
        <tr>
            <td>Biaya Pengantaran</td>
            <td class="text-right">+ Rp {{ number_format($order->delivery_fee, 0, ',', '.') }}</td>
        </tr>
        @endif
        <tr class="bold" style="font-size: 9pt;">
            <td>TOTAL TAGIHAN</td>
            <td class="text-right">Rp {{ number_format($order->total_amount, 0, ',', '.') }}</td>
        </tr>
        <tr>
            <td>Status Pembayaran</td>
            <td class="text-right bold">
                @if($order->payment_status === 'lunas')
                    [ LUNAS ]
                @else
                    [ BELUM LUNAS ]
                @endif
            </td>
        </tr>
    </table>

    <div class="divider"></div>

    <div class="footer">
        <p class="bold">TERIMA KASIH ATAS KEPERCAYAAN ANDA</p>
        <p>Klaim cucian maksimal 3 hari sejak nota diterbitkan dengan membawa struk fisik/digital ini.</p>
        <p style="margin-top: 4px; font-size: 6.5pt; color: #777;">Sistem POS Kasir Cuci &copy; {{ date('Y') }} Cahaya Laundry</p>
    </div>
</body>
</html>
