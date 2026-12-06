<?php

namespace App\Services;

use App\Models\Order;

class WhatsAppMapsService
{
    public const DEMO_COURIER_GROUP_URL = 'https://chat.whatsapp.com/CEBJbW3mijx96zGKsyXeVO';

    /**
     * Normalize phone number to international format (62...) without '+' or spaces.
     */
    public static function normalizePhone(?string $phone): string
    {
        if (!$phone) {
            return '';
        }

        $digits = preg_replace('/[^0-9]/', '', $phone);

        if (str_starts_with($digits, '0')) {
            return '62' . substr($digits, 1);
        }

        if (str_starts_with($digits, '8')) {
            return '62' . $digits;
        }

        return $digits;
    }

    /**
     * Generate Google Maps Universal Directions URL (Zero API Cost).
     * Format: https://www.google.com/maps/dir/?api=1&destination=LAT,LONG
     */
    public static function generateMapsUrl(Order $order, ?string $origin = null, bool $reverse = false): ?string
    {
        $destination = null;
        if ($order->latitude !== null && $order->longitude !== null) {
            $lat = (float) $order->latitude;
            $lng = (float) $order->longitude;
            $destination = "{$lat},{$lng}";
        } elseif (!empty($order->customer_address)) {
            $destination = urlencode($order->customer_address);
        }

        if (!$destination) {
            return null;
        }

        if ($origin && $reverse) {
            return "https://www.google.com/maps/dir/?api=1&origin={$destination}&destination=" . urlencode($origin);
        }

        if ($origin) {
            return "https://www.google.com/maps/dir/?api=1&origin=" . urlencode($origin) . "&destination={$destination}";
        }

        return "https://www.google.com/maps/dir/?api=1&destination={$destination}";
    }

    /**
     * Generate WhatsApp Click-to-Chat URL for dispatching an order to a courier (RF-05, UC-05).
     */
    public static function generateCourierDispatchUrl(Order $order, string $courierPhone): array
    {
        $normalizedPhone = self::normalizePhone($courierPhone);
        $mapsUrl = self::generateMapsUrl($order);
        $totalFormatted = 'Rp ' . number_format((float) $order->total_amount, 0, ',', '.');
        $paymentLabel = $order->payment_status === 'lunas' ? 'LUNAS' : 'BELUM LUNAS (Tagih COD)';

        $lines = [
            "*TUGAS PENGANTARAN - CAHAYA LAUNDRY*",
            "No. Nota: *{$order->invoice_number}*",
            "Pelanggan: {$order->customer_name} ({$order->customer_phone})",
            "Alamat: " . ($order->customer_address ?: '-'),
            "Total Tagihan: *{$totalFormatted}* ({$paymentLabel})",
        ];

        if ($order->delivery_notes) {
            $lines[] = "Catatan: {$order->delivery_notes}";
        }

        if ($mapsUrl) {
            $lines[] = "Rute Maps: {$mapsUrl}";
        }

        $lines[] = "";
        $lines[] = "*Pengingat wajib kurir:*";
        $lines[] = "- Pastikan paket sesuai nomor nota sebelum berangkat.";
        $lines[] = "- Foto bukti serah terima saat paket diterima pelanggan.";
        $lines[] = "- Konfirmasi ke kasir jika pembayaran COD sudah diterima.";

        $text = implode("\n", $lines);
        $encodedText = urlencode($text);

        return [
            'whatsapp_url' => "https://api.whatsapp.com/send?phone={$normalizedPhone}&text={$encodedText}",
            'courier_group_url' => self::DEMO_COURIER_GROUP_URL,
            'maps_url' => $mapsUrl,
            'message_text' => $text,
        ];
    }
}
