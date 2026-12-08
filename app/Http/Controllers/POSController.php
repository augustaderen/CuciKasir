<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use App\Models\OrderItem;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Validator;
use Barryvdh\DomPDF\Facade\Pdf;

class POSController extends Controller
{
    /**
     * Customer Lookup with Caching based on Phone Number (RF-04.1)
     * Checks `customers` table first, with fallback to latest `orders` row.
     */
    public function lookupCustomer(Request $request)
    {
        $raw = preg_replace('/[^0-9]/', '', $request->query('phone', ''));
        if (str_starts_with($raw, '62')) {
            $phone = '0' . substr($raw, 2);
        } elseif ($raw !== '' && !str_starts_with($raw, '0')) {
            $phone = '0' . $raw;
        } else {
            $phone = $raw;
        }

        if (strlen($phone) < 8) {
            return response()->json([
                'success' => false,
                'message' => 'Masukkan nomor telepon minimal 8 digit',
            ], 422);
        }

        // Cache for 10 minutes to reduce database queries (SOW Requirement)
        $cacheKey = "customer_lookup_{$phone}";

        $customerData = Cache::remember($cacheKey, 600, function () use ($phone) {
            $customer = Customer::where('phone', $phone)->first();
            $totalOrders = Order::where('customer_phone', $phone)->count();

            if ($customer) {
                return [
                    'customer_id' => $customer->id,
                    'customer_name' => $customer->name,
                    'customer_phone' => $customer->phone,
                    'customer_address' => $customer->address,
                    'latitude' => $customer->latitude,
                    'longitude' => $customer->longitude,
                    'last_order_at' => optional($customer->updated_at)->toIso8601String(),
                    'total_orders' => $totalOrders,
                ];
            }

            $latestOrder = Order::where('customer_phone', $phone)
                ->orderBy('id', 'desc')
                ->first();

            if (!$latestOrder) {
                return null;
            }

            return [
                'customer_id' => $latestOrder->customer_id,
                'customer_name' => $latestOrder->customer_name,
                'customer_phone' => $latestOrder->customer_phone,
                'customer_address' => $latestOrder->customer_address,
                'latitude' => $latestOrder->latitude,
                'longitude' => $latestOrder->longitude,
                'last_order_at' => $latestOrder->created_at->toIso8601String(),
                'total_orders' => $totalOrders,
            ];
        });

        if (!$customerData) {
            return response()->json([
                'success' => true,
                'found' => false,
                'message' => 'Pelanggan baru (belum pernah bertransaksi)',
                'data' => null,
            ]);
        }

        return response()->json([
            'success' => true,
            'found' => true,
            'message' => 'Data pelanggan ditemukan',
            'data' => $customerData,
        ]);
    }

    /**
     * Calculate and Checkout Order
     * All price calculations & deadlines are performed STRICTLY ON BACKEND
     */
    public function checkout(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'customer_name' => 'required|string|max:100',
            'customer_phone' => ['required', 'string', 'regex:/^[0-9]{8,20}$/'],
            'customer_address' => 'nullable|string',
            'delivery_type' => 'required|in:ambil_sendiri,antar_jemput',
            'latitude' => 'nullable|numeric',
            'longitude' => 'nullable|numeric',
            'delivery_notes' => 'nullable|string',
            'service_type' => 'required|in:reguler,express',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|numeric|min:0.01',
            'items.*.item_notes' => 'nullable|string',
            'payment_status' => 'required|in:belum_lunas,lunas',
            'paid_amount' => 'nullable|numeric|min:0',
            // Option to adjust regular hours between 48-96h, default 72h
            'estimated_hours' => 'nullable|integer|between:48,96',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validasi transaksi gagal',
                'errors' => $validator->errors(),
            ], 422);
        }

        DB::beginTransaction();
        try {
            // 1. Calculate Items & Subtotal on Backend
            $subtotal = 0;
            $orderItemsData = [];

            foreach ($request->items as $item) {
                $product = Product::findOrFail($item['product_id']);
                $qty = round((float) $item['quantity'], 2); // 2 decimal digits
                $itemSubtotal = round($qty * (float) $product->price, 2);

                $subtotal += $itemSubtotal;
                $orderItemsData[] = [
                    'product_id' => $product->id,
                    'quantity' => $qty,
                    'unit_price' => $product->price,
                    'subtotal' => $itemSubtotal,
                    'item_notes' => $item['item_notes'] ?? null,
                ];
            }

            // 2. Surcharges & Fees
            // Express service surcharge (e.g., 50% extra or flat configurable)
            $expressSurcharge = ($request->service_type === 'express') ? round($subtotal * 0.5, 2) : 0;
            
            // Delivery fee (e.g. flat 10000 if antar_jemput, or 0 if ambil_sendiri)
            $deliveryFee = ($request->delivery_type === 'antar_jemput') ? 10000.00 : 0.00;

            $totalAmount = $subtotal + $expressSurcharge + $deliveryFee;

            // 3. Calculate Deadline strictly on backend
            // Express: 24 hours. Reguler: default 72 hours (or customizable 48-96h)
            $now = Carbon::now();
            if ($request->service_type === 'express') {
                $deadlineAt = (clone $now)->addHours(24);
            } else {
                $hours = $request->input('estimated_hours', 72);
                $deadlineAt = (clone $now)->addHours($hours);
            }

            // 4. Generate Unique Invoice Number (e.g., INV-20261115-0001)
            $datePrefix = $now->format('Ymd');
            $dailyCount = Order::whereDate('created_at', $now->toDateString())->count() + 1;
            $invoiceNumber = sprintf('INV-%s-%04d', $datePrefix, $dailyCount);

            // Validate paid_amount when payment_status is lunas (Poin 11)
            if ($request->payment_status === 'lunas' && $request->filled('paid_amount')) {
                $paidAmount = (float) $request->input('paid_amount');
                if ($paidAmount < $totalAmount) {
                    DB::rollBack();
                    return response()->json([
                        'success' => false,
                        'message' => 'Nominal uang diterima kurang dari total tagihan.',
                        'shortfall' => round($totalAmount - $paidAmount, 2),
                    ], 422);
                }
            }

            // 5. Upsert Customer & Create Order (RF-04.1)
            $cleanPhone = preg_replace('/[^0-9]/', '', $request->customer_phone);
            if (str_starts_with($cleanPhone, '62')) {
                $cleanPhone = '0' . substr($cleanPhone, 2);
            } elseif ($cleanPhone !== '' && !str_starts_with($cleanPhone, '0')) {
                $cleanPhone = '0' . $cleanPhone;
            }

            $customer = Customer::updateOrCreate(
                ['phone' => $cleanPhone],
                [
                    'name' => trim($request->customer_name),
                    'address' => $request->customer_address ?: null,
                    'latitude' => $request->latitude,
                    'longitude' => $request->longitude,
                ]
            );

            $order = Order::create([
                'invoice_number' => $invoiceNumber,
                'user_id' => auth('api')->id(),
                'courier_id' => null, // Courier will be assigned later or by queue
                'customer_id' => $customer->id,
                'customer_name' => trim($request->customer_name),
                'customer_phone' => $cleanPhone,
                'customer_address' => $request->customer_address,
                'delivery_type' => $request->delivery_type,
                'latitude' => $request->latitude,
                'longitude' => $request->longitude,
                'delivery_notes' => $request->delivery_notes,
                'service_type' => $request->service_type,
                'status' => 'antrean',
                'deadline_at' => $deadlineAt,
                'subtotal' => $subtotal,
                'express_surcharge' => $expressSurcharge,
                'delivery_fee' => $deliveryFee,
                'total_amount' => $totalAmount,
                'payment_status' => $request->payment_status,
            ]);

            // 6. Save Items
            foreach ($orderItemsData as $itemData) {
                $order->items()->create($itemData);
            }

            // Invalidate/refresh customer lookup cache
            Cache::forget("customer_lookup_{$order->customer_phone}");

            DB::commit();

            // Load relations for response
            $order->load(['items.product', 'user']);

            return response()->json([
                'success' => true,
                'message' => 'Transaksi kasir berhasil disimpan',
                'data' => $order,
            ], 201);

        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Gagal memproses transaksi: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Cetak dan Unduh Nota Transaksi Format PDF (RF-01.17, UC-04)
     * Format thermal kasir 80mm
     */
    public function downloadReceipt(Request $request, $id)
    {
        $order = Order::with(['items.product', 'user'])->find($id);

        if (!$order) {
            return response()->json([
                'success' => false,
                'message' => 'Pesanan dengan ID tersebut tidak ditemukan.',
            ], 404);
        }

        $pdf = Pdf::loadView('receipts.thermal', compact('order'))
            ->setPaper([0, 0, 226.77, 600], 'portrait'); // ~80mm width standard thermal roll

        $filename = "Nota-{$order->invoice_number}.pdf";

        // If stream requested, display inline in browser/iframe, otherwise download
        if ($request->query('mode') === 'stream') {
            return $pdf->stream($filename);
        }

        return $pdf->download($filename);
    }

    /**
     * Riwayat Transaksi & Filter Pencarian (RF-16, RF-01.17)
     */
    public function listOrders(Request $request)
    {
        $query = Order::with(['items.product', 'user', 'courier'])
            ->orderBy('created_at', 'desc');

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('user_id')) {
            $query->where('user_id', $request->query('user_id'));
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', $request->query('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', $request->query('date_to'));
        }

        if ($request->filled('search')) {
            $search = $request->query('search');
            $query->where(function ($q) use ($search) {
                $q->where('invoice_number', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%")
                    ->orWhere('customer_phone', 'like', "%{$search}%");
            });
        }

        return response()->json([
            'success' => true,
            'data' => $query->paginate(20),
        ]);
    }

    /**
     * Edit Pesanan saat status masih 'antrean' (Poin 13)
     */
    public function updateOrder(Request $request, $id)
    {
        $order = Order::with('items')->find($id);

        if (!$order) {
            return response()->json(['success' => false, 'message' => 'Pesanan tidak ditemukan.'], 404);
        }

        if ($order->status !== 'antrean') {
            return response()->json([
                'success' => false,
                'message' => 'Pesanan hanya dapat diedit saat masih berstatus Antrean Masuk.',
            ], 422);
        }

        $validator = Validator::make($request->all(), [
            'customer_name' => 'sometimes|required|string|max:100',
            'customer_phone' => ['sometimes', 'required', 'string', 'regex:/^[0-9]{8,20}$/'],
            'service_type' => 'sometimes|in:reguler,express',
            'delivery_type' => 'sometimes|in:ambil_sendiri,antar_jemput',
            'customer_address' => 'nullable|string',
            'latitude' => 'nullable|numeric',
            'longitude' => 'nullable|numeric',
            'delivery_notes' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|numeric|min:0.01',
            'items.*.item_notes' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['success' => false, 'errors' => $validator->errors()], 422);
        }

        DB::beginTransaction();
        try {
            $subtotal = 0;
            $orderItemsData = [];

            foreach ($request->items as $item) {
                $product = Product::findOrFail($item['product_id']);
                $qty = round((float) $item['quantity'], 2);
                $lineSubtotal = round($qty * (float) $product->price, 2);

                $subtotal += $lineSubtotal;
                $orderItemsData[] = [
                    'product_id' => $product->id,
                    'quantity' => $qty,
                    'unit_price' => $product->price,
                    'subtotal' => $lineSubtotal,
                    'item_notes' => $item['item_notes'] ?? null,
                ];
            }

            $serviceType = $request->input('service_type', $order->service_type);
            $deliveryType = $request->input('delivery_type', $order->delivery_type);
            $expressSurcharge = ($serviceType === 'express') ? round($subtotal * 0.5, 2) : 0;
            $deliveryFee = ($deliveryType === 'antar_jemput') ? 10000.00 : 0;
            $totalAmount = round($subtotal + $expressSurcharge + $deliveryFee, 2);

            $order->update([
                'customer_name' => $request->filled('customer_name') ? trim($request->customer_name) : $order->customer_name,
                'customer_phone' => $request->filled('customer_phone') ? preg_replace('/[^0-9]/', '', $request->customer_phone) : $order->customer_phone,
                'service_type' => $serviceType,
                'delivery_type' => $deliveryType,
                'customer_address' => $request->has('customer_address') ? $request->input('customer_address') : $order->customer_address,
                'latitude' => $request->has('latitude') ? $request->input('latitude') : $order->latitude,
                'longitude' => $request->has('longitude') ? $request->input('longitude') : $order->longitude,
                'delivery_notes' => $request->has('delivery_notes') ? $request->input('delivery_notes') : $order->delivery_notes,
                'subtotal' => $subtotal,
                'express_surcharge' => $expressSurcharge,
                'delivery_fee' => $deliveryFee,
                'total_amount' => $totalAmount,
            ]);

            $order->items()->delete();
            foreach ($orderItemsData as $itemData) {
                $order->items()->create($itemData);
            }

            DB::commit();
            $order->load(['items.product', 'user']);

            return response()->json([
                'success' => true,
                'message' => 'Pesanan berhasil diperbarui',
                'data' => $order,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Gagal memperbarui pesanan: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Generate URL WhatsApp Click-to-Chat + Link Nota untuk Pelanggan (Poin 12)
     */
    public function sendReceiptWhatsApp($id)
    {
        $order = Order::find($id);

        if (!$order) {
            return response()->json(['success' => false, 'message' => 'Pesanan tidak ditemukan.'], 404);
        }

        $phone = \App\Services\WhatsAppMapsService::normalizePhone($order->customer_phone);
        $receiptUrl = url("/api/orders/{$order->id}/receipt?mode=stream");
        $totalFormatted = 'Rp ' . number_format((float) $order->total_amount, 0, ',', '.');

        $text = implode("\n", [
            "*NOTA TRANSAKSI - CAHAYA LAUNDRY*",
            "Halo *{$order->customer_name}*, terima kasih telah mencuci di Cahaya Laundry.",
            "No. Nota: *{$order->invoice_number}*",
            "Total Tagihan: *{$totalFormatted}* (" . strtoupper(str_replace('_', ' ', $order->payment_status)) . ")",
            "Lihat/Unduh Nota: {$receiptUrl}",
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'whatsapp_url' => "https://api.whatsapp.com/send?phone={$phone}&text=" . urlencode($text),
                'receipt_url' => $receiptUrl,
                'message_text' => $text,
            ],
        ]);
    }
}
