<?php

namespace App\Http\Controllers;

use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class QueueController extends Controller
{
    /**
     * Get queue board with SOW priority:
     * 1. Overdue orders (deadline_at < now)
     * 2. Express orders
     * 3. Reguler orders targeting today
     * 4. Remaining orders by deadline ascending
     */
    public function index(Request $request)
    {
        $now = Carbon::now();

        // Orders currently in queue or processing
        $activeStatuses = ['antrean', 'proses'];

        $orders = Order::with(['items.product', 'user', 'courier'])
            ->whereIn('status', $activeStatuses)
            ->get();

        // Calculate deadline indicator and sort strictly as per SOW requirements
        $transformed = $orders->map(function ($order) use ($now) {
            $deadline = Carbon::parse($order->deadline_at);
            $hoursLeft = $now->diffInHours($deadline, false); // negative if overdue

            // Color indicator logic:
            // Red: Overdue or < 6 hours remaining
            // Yellow: 6 - 24 hours remaining
            // Green: > 24 hours remaining
            if ($hoursLeft < 0) {
                $indicator = 'red';
                $isOverdue = true;
                $priorityRank = 1; // Highest priority
            } elseif ($hoursLeft <= 6) {
                $indicator = 'red';
                $isOverdue = false;
                $priorityRank = 2;
            } elseif ($hoursLeft <= 24) {
                $indicator = 'yellow';
                $isOverdue = false;
                $priorityRank = 3;
            } else {
                $indicator = 'green';
                $isOverdue = false;
                $priorityRank = 4;
            }

            // Secondary weight: Express comes before Reguler
            $expressBonus = ($order->service_type === 'express') ? 0 : 1;

            return [
                'order' => $order,
                'hours_left' => round($hoursLeft, 1),
                'is_overdue' => $isOverdue,
                'indicator' => $indicator,
                'priority_rank' => $priorityRank,
                'service_bonus' => $expressBonus,
            ];
        });

        // Sort: priorityRank ASC -> service_bonus ASC -> deadline_at ASC
        $sorted = $transformed->sort(function ($a, $b) {
            if ($a['priority_rank'] !== $b['priority_rank']) {
                return $a['priority_rank'] <=> $b['priority_rank'];
            }
            if ($a['service_bonus'] !== $b['service_bonus']) {
                return $a['service_bonus'] <=> $b['service_bonus'];
            }
            return Carbon::parse($a['order']->deadline_at) <=> Carbon::parse($b['order']->deadline_at);
        })->values();

        return response()->json([
            'success' => true,
            'data' => $sorted,
            'summary' => [
                'total_in_queue' => $orders->count(),
                'overdue_count' => $sorted->where('is_overdue', true)->count(),
                'express_count' => $orders->where('service_type', 'express')->count(),
            ],
        ]);
    }

    /**
     * Update order status (antrean -> proses -> selesai -> diantar / diambil) & optional payment_status
     */
    public function updateStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'sometimes|in:antrean,proses,selesai,diantar,diambil,batal',
            'payment_status' => 'sometimes|in:belum_lunas,lunas',
        ]);

        $order = Order::findOrFail($id);
        $oldStatus = $order->status;

        if ($request->filled('status')) {
            $order->status = $request->status;
        }
        if ($request->filled('payment_status')) {
            $order->payment_status = $request->payment_status;
        }
        $order->save();

        $newStatus = $order->status;

        // Trigger notification tracking or mock WhatsApp gateway
        if ($newStatus === 'selesai' && !$order->wa_ready_sent_at) {
            $order->update(['wa_ready_sent_at' => Carbon::now()]);
        } elseif ($newStatus === 'diambil' && !$order->wa_picked_sent_at) {
            $order->update(['wa_picked_sent_at' => Carbon::now()]);
        }

        return response()->json([
            'success' => true,
            'message' => "Status pesanan berhasil diubah dari {$oldStatus} ke {$newStatus}",
            'data' => $order,
        ]);
    }
}
