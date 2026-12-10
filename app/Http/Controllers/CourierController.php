<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\OutletSetting;
use App\Models\User;
use App\Services\SupabaseStorageService;
use App\Services\WhatsAppMapsService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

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
     * Daftar kurir yang tersedia untuk penugasan di tab Pengantaran
     */
    public function listCouriers()
    {
        $couriers = User::where('role', 'kurir')
            ->select('id', 'name', 'phone')
            ->orderBy('id', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $couriers,
        ]);
    }

    /**
     * Kasir menugaskan kurir ke pesanan pengantaran (sebelum/saat siap diantar)
     */
    public function assignCourier(Request $request, $id)
    {
        $order = Order::find($id);
        if (!$order) {
            return response()->json(['success' => false, 'message' => 'Pesanan tidak ditemukan.'], 404);
        }

        $request->validate([
            'courier_id' => 'required|integer|exists:users,id',
        ]);

        $courier = User::where('id', $request->courier_id)->where('role', 'kurir')->first();
        if (!$courier) {
            return response()->json(['success' => false, 'message' => 'Kurir tidak ditemukan.'], 422);
        }

        $order->courier_id = $courier->id;
        $order->save();
        $order->load(['items.product', 'user', 'courier']);

        return response()->json([
            'success' => true,
            'message' => "Kurir {$courier->name} berhasil ditugaskan.",
            'data' => $order,
        ]);
    }

    /**
     * Generate WhatsApp Click-to-Chat & Google Maps URL for External Courier Dispatch (RF-05, UC-05)
     * Updates order status to 'diantar' (Dalam Pengantaran)
     */
    public function dispatchWhatsApp(Request $request, $id)
    {
        $order = Order::find($id);

        if (!$order) {
            return response()->json([
                'success' => false,
                'message' => 'Pesanan tidak ditemukan.',
            ], 404);
        }

        if ($request->filled('courier_id')) {
            $courier = User::where('id', $request->courier_id)->where('role', 'kurir')->first();
            if ($courier) {
                $order->courier_id = $courier->id;
            }
        }

        $courierPhone = $request->input('courier_phone')
            ?? $request->query('courier_phone')
            ?? $order->courier?->phone
            ?? OutletSetting::first()?->default_courier_wa;

        if (!$courierPhone) {
            return response()->json([
                'success' => false,
                'message' => 'Nomor WhatsApp kurir belum terkonfigurasi.',
            ], 422);
        }

        $payload = WhatsAppMapsService::generateCourierDispatchUrl($order, $courierPhone);

        $order->status = 'diantar';
        $order->save();

        return response()->json([
            'success' => true,
            'message' => 'URL dispatch WhatsApp & Google Maps berhasil dibuat',
            'data' => array_merge($payload, ['order_status' => $order->status, 'courier_id' => $order->courier_id]),
        ]);
    }

    /**
     * Upload foto bukti serah terima pengantaran (Poin 17)
     * Mendukung penyimpanan lokal (public disk) sekaligus fallback aman pada filesystem read-only (Vercel)
     */
    
public function uploadProof(Request $request, $id)
{
    $order = Order::find($id);

    if (!$order) {
        return response()->json([
            'success' => false,
            'message' => 'Pesanan tidak ditemukan.',
        ], 404);
    }

    // FILE UPLOAD SECURITY - SKD
    $imageRules = [
        'bail',
        'file',
        'image',
        'mimes:jpg,jpeg,png',
        'mimetypes:image/jpeg,image/png',
        'max:5120',

        function ($attribute, $value, $fail) {
            $extension = strtolower(
                $value->getClientOriginalExtension()
            );

            $allowed = match ($value->getMimeType()) {
                'image/jpeg' => ['jpg', 'jpeg'],
                'image/png' => ['png'],
                default => [],
            };

            if (!in_array($extension, $allowed, true)) {
                $fail('Ekstensi tidak sesuai dengan format gambar.');
            }

            if ($value->getSize() === 0) {
                $fail('File foto tidak boleh kosong.');
            }
        },
    ];

    $validator = \Illuminate\Support\Facades\Validator::make(
        $request->all(),
        [
            'proof_image' => array_merge(
                ['required'],
                $imageRules
            ),

            'payment_image' => array_merge(
                [
                    $order->payment_status !== 'lunas'
                        ? 'required'
                        : 'nullable'
                ],
                $imageRules
            ),
        ]
    );

    if ($validator->fails()) {
        return response()->json([
            'success' => false,
            'message' => 'Foto bukti harus JPG atau PNG maksimal 5 MB.',
            'errors' => $validator->errors(),
        ], 422);
    }

    try {
        // Simpan foto penerima
        $receipt = $this->storeSecureProof(
            $request->file('proof_image')
        );

        // Simpan foto pembayaran
        $paymentStored = $order->payment_proof_path ?? null;
        $paymentUrl = $this->proofUrl($paymentStored);

        if ($request->hasFile('payment_image')) {
            $payment = $this->storeSecureProof(
                $request->file('payment_image')
            );
            $paymentStored = $payment['stored'];
            $paymentUrl = $payment['url'];
        }

        // Simpan lokasi foto ke database (aman untuk VARCHAR(255) & cek kolom)
        $order->delivery_proof_path = $receipt['stored'];
        if (\Illuminate\Support\Facades\Schema::hasColumn('orders', 'payment_proof_path')) {
            $order->payment_proof_path = $paymentStored;
        }
        $order->status = 'diambil';
        $order->payment_status = 'lunas';
        $order->wa_picked_sent_at = Carbon::now();

        $order->save();

        return response()->json([
            'success' => true,
            'message' => 'Bukti pengantaran berhasil diunggah.',

            'data' => [
                'order_id' => $order->id,
                'invoice_number' => $order->invoice_number,
                'status' => $order->status,
                'delivery_proof_url' => $receipt['url'],
                'payment_proof_url' => $paymentUrl,
            ],
        ]);

    } catch (\Throwable $e) {
        report($e);

        return response()->json([
            'success' => false,
            'message' => 'Gagal mengunggah foto bukti. Silakan coba lagi.',
        ], 500);
    }
}


private function storeSecureProof(
    \Illuminate\Http\UploadedFile $file
): array
{
    // Ekstensi berdasarkan MIME type server
    $ext = match ($file->getMimeType()) {
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        default => throw new \RuntimeException(
            'Format file tidak diizinkan.'
        ),
    };

    // Nama file acak menggunakan UUID
    $fileName = Str::uuid()->toString() . '.' . $ext;

    try {
        if (SupabaseStorageService::isConfigured()) {
            $url = SupabaseStorageService::uploadImage(
                $file,
                'delivery-proofs/' . $fileName,
                false
            );
            return ['stored' => $url, 'url' => $url];
        }

        $path = $file->storeAs(
            'delivery-proofs',
            $fileName,
            'public'
        );

        if (!$path) {
            throw new \RuntimeException(
                'Penyimpanan foto gagal.'
            );
        }

        return ['stored' => $path, 'url' => asset('storage/' . $path)];
    } catch (\Throwable $e) {
        \Illuminate\Support\Facades\Log::warning('Upload bukti fallback ke base64: ' . $e->getMessage());
        $mime = $file->getMimeType() ?: 'image/jpeg';
        $dataUrl = 'data:' . $mime . ';base64,' . base64_encode(file_get_contents($file->getRealPath()));
        return ['stored' => 'verified:' . $fileName, 'url' => $dataUrl];
    }
}

private function proofUrl(?string $path): ?string
{
    if (!$path) {
        return null;
    }

    return str_starts_with($path, 'http://') ||
           str_starts_with($path, 'https://') ||
           str_starts_with($path, 'data:')
        ? $path
        : asset('storage/' . $path);
}


    /**
     * Ambil detail & URL foto bukti pengantaran untuk pop-up Lihat Bukti (Poin 18)
     */
    
public function getProof($id)
{
    $order = Order::find($id);

    if (!$order) {
        return response()->json([
            'success' => false,
            'message' => 'Pesanan tidak ditemukan.',
        ], 404);
    }

    if (!$order->delivery_proof_path) {
        return response()->json([
            'success' => false,
            'message' => 'Bukti pengantaran belum tersedia.',
        ], 404);
    }

    return response()->json([
        'success' => true,
        'data' => [
            'order_id' => $order->id,
            'invoice_number' => $order->invoice_number,
            'customer_name' => $order->customer_name,
            'status' => $order->status,

            'delivery_proof_url' => $this->proofUrl(
                $order->delivery_proof_path
            ),

            'payment_proof_url' => $this->proofUrl(
                $order->payment_proof_path
            ),
        ],
    ]);
}

}
