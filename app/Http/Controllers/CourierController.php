<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\User;
use App\Services\WhatsAppMapsService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class CourierController extends Controller
{
    /**
     * Courier Dashboard: stats & summary
     */
    public function dashboard(Request $request)
    {
        $courierId = auth('api')->id();

        $assignedDeliveries = Order::where('courier_id', $courierId)
            ->whereIn('status', ['selesai', 'diantar'])
            ->where('delivery_type', 'antar_jemput')
            ->count();

        $completedToday = Order::where('courier_id', $courierId)
            ->where('status', 'diambil')
            ->whereDate('updated_at', Carbon::today())
            ->count();

        $pendingPickup = Order::where('delivery_type', 'antar_jemput')
            ->whereNull('courier_id')
            ->whereIn('status', ['selesai', 'proses'])
            ->count();

        return response()->json([
            'success' => true,
            'data' => [
                'active_assigned' => $assignedDeliveries,
                'completed_today' => $completedToday,
                'available_pool' => $pendingPickup,
            ],
        ]);
    }

    /**
     * List deliveries assigned to the logged-in courier
     * Includes delivery address, GPS coordinates (Maps), and customer details
     */
    public function myDeliveries(Request $request)
    {
        $courierId = auth('api')->id();

        $deliveries = Order::with(['items.product', 'user'])
            ->where('courier_id', $courierId)
            ->where('delivery_type', 'antar_jemput')
            ->whereIn('status', ['selesai', 'diantar'])
            ->orderBy('deadline_at', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $deliveries,
        ]);
    }

    /**
     * Available delivery pool (orders needing courier assignment)
     */
    public function unassignedDeliveries(Request $request)
    {
        $deliveries = Order::with(['items.product', 'user'])
            ->whereNull('courier_id')
            ->where('delivery_type', 'antar_jemput')
            ->whereIn('status', ['selesai', 'proses'])
            ->orderBy('deadline_at', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $deliveries,
        ]);
    }

    /**
     * Courier claims / Kasir assigns delivery to courier
     */
    public function claimOrAssign(Request $request, $id)
    {
        $order = Order::findOrFail($id);

        $courierId = $request->input('courier_id', auth('api')->id());

        // Validate user is courier
        $courier = User::where('id', $courierId)->where('role', 'kurir')->firstOrFail();

        $order->courier_id = $courier->id;
        $order->status = 'diantar';
        $order->save();

        return response()->json([
            'success' => true,
            'message' => "Pengantaran berhasil ditugaskan ke kurir {$courier->name}",
            'data' => $order,
        ]);
    }

    /**
     * Delivery history for courier
     */
    public function history(Request $request)
    {
        $courierId = auth('api')->id();

        $history = Order::with('items.product')
            ->where('courier_id', $courierId)
            ->whereIn('status', ['diambil'])
            ->orderBy('updated_at', 'desc')
            ->paginate(15);

        return response()->json([
            'success' => true,
            'data' => $history,
        ]);
    }

    /**
     * Mark order as successfully delivered
     */
    public function markDelivered($id)
    {
        $order = Order::where('courier_id', auth('api')->id())->findOrFail($id);

        $order->status = 'diambil';
        $order->payment_status = 'lunas';
        $order->wa_picked_sent_at = Carbon::now();
        $order->save();

        return response()->json([
            'success' => true,
            'message' => 'Pesanan berhasil diserahkan dan diselesaikan',
            'data' => $order,
        ]);
    }

    /**
     * Generate WhatsApp Click-to-Chat & Google Maps URL for Courier Dispatch (RF-05, UC-05)
     */
    public function dispatchWhatsApp(Request $request, $id)
    {
        $order = Order::with('courier')->find($id);

        if (!$order) {
            return response()->json([
                'success' => false,
                'message' => 'Pesanan tidak ditemukan.',
            ], 404);
        }

        $courierPhone = $request->query('courier_phone')
            ?? $order->courier?->phone
            ?? User::where('role', 'kurir')->whereNotNull('phone')->value('phone');

        if (!$courierPhone) {
            return response()->json([
                'success' => false,
                'message' => 'Nomor WhatsApp kurir belum terkonfigurasi.',
            ], 422);
        }

        $payload = WhatsAppMapsService::generateCourierDispatchUrl($order, $courierPhone);

        return response()->json([
            'success' => true,
            'message' => 'URL dispatch WhatsApp & Google Maps berhasil dibuat',
            'data' => $payload,
        ]);
    }
}
