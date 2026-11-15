<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Support\Facades\Log;

class WhatsAppService
{
    /**
     * Send initial transaction receipt via WhatsApp Gateway
     */
    public function sendInitialReceipt(Order $order): bool
    {
        $message = "Halo {$order->customer_name},\n"
            . "Terima kasih telah mencuci di Cahaya Laundry!\n\n"
            . "No. Nota: {$order->invoice_number}\n"
            . "Layanan: " . strtoupper($order->service_type) . "\n"
            . "Estimasi Selesai: " . $order->deadline_at->format('d M Y H:i') . "\n"
            . "Total Biaya: Rp " . number_format($order->total_amount, 0, ',', '.') . "\n"
            . "Status Bayar: " . strtoupper(str_replace('_', ' ', $order->payment_status)) . "\n\n"
            . "Kami akan mengabari Anda setelah cucian Anda selesai dikerjakan.";

        return $this->sendMessage($order->customer_phone, $message);
    }

    /**
     * Send notification that laundry is finished and ready for pickup / delivery
     */
    public function sendReadyNotification(Order $order): bool
    {
        $pickupText = ($order->delivery_type === 'antar_jemput') 
            ? "Kurir kami akan segera mengantarkan ke alamat Anda." 
            : "Silakan datang ke outlet Cahaya Laundry untuk mengambil cucian Anda.";

        $message = "Halo {$order->customer_name},\n"
            . "Kabar baik! Cucian Anda dengan No. Nota *{$order->invoice_number}* sudah SELESAI dikerjakan dan wangi.\n\n"
            . $pickupText . "\n\n"
            . "Terima kasih atas kepercayaannya!";

        return $this->sendMessage($order->customer_phone, $message);
    }

    /**
     * Send 72-hour stagnant reminder
     */
    public function sendStagnantReminder(Order $order): bool
    {
        $message = "Halo {$order->customer_name},\n"
            . "Pengingat dari Cahaya Laundry: Cucian Anda dengan No. Nota *{$order->invoice_number}* telah selesai lebih dari 3 hari yang lalu.\n"
            . "Mohon segera diambil di outlet kami ya.\n\n"
            . "Terima kasih!";

        return $this->sendMessage($order->customer_phone, $message);
    }

    /**
     * Mock / Real WhatsApp gateway integration dispatch
     */
    protected function sendMessage(string $phone, string $message): bool
    {
        // Log WhatsApp dispatch for audit & debugging
        Log::info("[WhatsApp Gateway Dispatch] To: {$phone} | Content: {$message}");
        
        // Future HTTP call to WA Gateway provider (e.g., Fonnte, Wablas, Whacenter, Twilio)
        return true;
    }
}
