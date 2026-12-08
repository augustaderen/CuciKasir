<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Category;
use App\Models\Product;
use App\Models\Order;
use App\Models\OutletSetting;
use App\Services\SupabaseStorageService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class AdminController extends Controller
{
    /**
     * Operational Dashboard Summary
     */
    public function dashboard()
    {
        $today = Carbon::today();

        $todayRevenue = Order::whereDate('created_at', $today)->sum('total_amount');
        $todayOrdersCount = Order::whereDate('created_at', $today)->count();
        $inQueueCount = Order::whereIn('status', ['antrean', 'proses'])->count();
        $completedTodayCount = Order::whereDate('updated_at', $today)->where('status', 'diambil')->count();

        // 72h overdue / stagnant orders reminder count (SOW requirement)
        $stagnantThreshold = Carbon::now()->subHours(72);
        $stagnantOrders = Order::whereIn('status', ['selesai'])
            ->where('updated_at', '<=', $stagnantThreshold)
            ->count();

        return response()->json([
            'success' => true,
            'data' => [
                'today_revenue' => (float) $todayRevenue,
                'today_orders' => $todayOrdersCount,
                'in_queue' => $inQueueCount,
                'completed_today' => $completedTodayCount,
                'stagnant_72h_count' => $stagnantOrders,
            ],
        ]);
    }

    /**
     * User Management (Admin, Kasir, Kurir)
     */
    public function listUsers()
    {
        return response()->json([
            'success' => true,
            'data' => User::select('id', 'name', 'email', 'phone', 'role', 'cashier_code', 'created_at')->get(),
        ]);
    }

    public function createUser(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:100',
            'email' => 'required|email|unique:users,email',
            'phone' => 'nullable|string|max:20',
            'password' => 'required|string|min:6',
            'role' => 'required|in:admin,kasir,kurir',
        ]);

        if ($validator->fails()) {
            return response()->json(['success' => false, 'errors' => $validator->errors()], 422);
        }

        $cashierCode = $request->cashier_code ? strtoupper(trim($request->cashier_code)) : null;
        if ($request->role === 'kasir' && !$cashierCode) {
            do {
                $cashierCode = 'KSR-' . random_int(1000, 9999);
            } while (User::where('cashier_code', $cashierCode)->exists());
        }

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'phone' => $request->phone,
            'password' => Hash::make($request->password),
            'role' => $request->role,
            'cashier_code' => $cashierCode,
        ]);

        return response()->json(['success' => true, 'message' => 'User berhasil dibuat', 'data' => $user], 201);
    }

    /**
     * Category Management
     */
    public function listCategories()
    {
        return response()->json(['success' => true, 'data' => Category::withCount('products')->get()]);
    }

    public function createCategory(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:100',
            'type' => 'required|in:jasa,barang',
        ]);

        $category = Category::create($request->only('name', 'type'));
        return response()->json(['success' => true, 'message' => 'Kategori berhasil ditambahkan', 'data' => $category], 201);
    }

    /**
     * Product Management
     */
    public function listProducts()
    {
        return response()->json(['success' => true, 'data' => Product::with('category')->get()]);
    }

    public function createProduct(Request $request)
    {
        $request->validate([
            'category_id' => 'required|exists:categories,id',
            'name' => 'required|string|max:100',
            'price' => 'required|numeric|min:0',
            'unit' => 'required|string|max:20',
        ]);

        $product = Product::create($request->only('category_id', 'name', 'price', 'unit'));
        return response()->json(['success' => true, 'message' => 'Produk berhasil ditambahkan', 'data' => $product], 201);
    }

    /**
     * Outlet Settings & Delivery Policy Management (RF-02.08, RF-02.12)
     */
    public function getSettings()
    {
        $settings = OutletSetting::first();
        return response()->json([
            'success' => true,
            'data' => $settings,
        ]);
    }

    public function updateSettings(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'outlet_name' => 'sometimes|required|string|max:100',
            'logo_data' => 'nullable|string',
            'outlet_address' => 'nullable|string',
            'outlet_phone' => 'nullable|string|max:30',
            'receipt_footer' => 'nullable|string',
            'delivery_enabled' => 'sometimes|boolean',
            'max_delivery_radius_km' => 'sometimes|numeric|min:0|max:100',
            'default_courier_wa' => 'nullable|string|max:30',
            'operational_hours' => 'nullable|string|max:100',
            'ui_config' => 'sometimes|array',
        ]);

        if ($validator->fails()) {
            return response()->json(['success' => false, 'errors' => $validator->errors()], 422);
        }

        $data = $validator->validated();
        $settings = OutletSetting::firstOrCreate([], ['outlet_name' => 'Cahaya Laundry']);

        if (isset($data['ui_config']) && is_array($data['ui_config'])) {
            $existing = is_array($settings->ui_config) ? $settings->ui_config : [];
            $data['ui_config'] = array_merge($existing, $data['ui_config']);
        }

        $settings->update($data);

        return response()->json([
            'success' => true,
            'message' => 'Pengaturan outlet berhasil diperbarui',
            'data' => $settings,
        ]);
    }

    /**
     * Unggah file logo toko asli ke Supabase Storage (simpan URL gambar ke DB, bukan base64)
     */
    public function uploadLogo(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'logo' => 'required|file|mimes:png,jpg,jpeg,webp,svg|max:2048',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Logo harus berupa gambar PNG/JPG/WEBP/SVG maksimal 2MB.',
                'errors' => $validator->errors(),
            ], 422);
        }

        $file = $request->file('logo');
        $ext = strtolower($file->getClientOriginalExtension() ?: 'png');
        $objectPath = 'logos/outlet-logo-' . time() . '.' . $ext;

        try {
            if (SupabaseStorageService::isConfigured()) {
                $logoUrl = SupabaseStorageService::uploadImage($file, $objectPath);
            } else {
                $stored = $file->store('logos', 'public');
                $logoUrl = asset('storage/' . $stored);
            }
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'Gagal mengunggah logo: ' . $e->getMessage(),
            ], 500);
        }

        $settings = OutletSetting::firstOrCreate([], ['outlet_name' => 'Cahaya Laundry']);
        $settings->update(['logo_data' => $logoUrl]);

        return response()->json([
            'success' => true,
            'message' => 'Logo toko berhasil diunggah',
            'data' => [
                'logo_url' => $logoUrl,
                'settings' => $settings,
            ],
        ]);
    }

    public function updateUser(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|required|string|max:100',
            'phone' => 'nullable|string|max:20',
            'password' => 'nullable|string|min:6',
            'role' => 'sometimes|in:admin,kasir,kurir',
        ]);

        if ($validator->fails()) {
            return response()->json(['success' => false, 'errors' => $validator->errors()], 422);
        }

        $data = $validator->validated();
        if (!empty($data['password'])) {
            $data['password'] = Hash::make($data['password']);
        } else {
            unset($data['password']);
        }

        $user->update($data);

        return response()->json(['success' => true, 'message' => 'Akun pengguna diperbarui', 'data' => $user]);
    }

    public function deleteUser($id)
    {
        $user = User::findOrFail($id);
        if ($user->id === auth('api')->id()) {
            return response()->json(['success' => false, 'message' => 'Tidak dapat menghapus akun sendiri.'], 422);
        }
        $user->delete();
        return response()->json(['success' => true, 'message' => 'Akun pengguna dihapus']);
    }

    public function updateCategory(Request $request, $id)
    {
        $category = Category::findOrFail($id);
        $request->validate([
            'name' => 'sometimes|required|string|max:100',
            'type' => 'sometimes|in:jasa,barang',
        ]);
        $category->update($request->only('name', 'type'));
        return response()->json(['success' => true, 'message' => 'Kategori diperbarui', 'data' => $category]);
    }

    public function deleteCategory($id)
    {
        $category = Category::findOrFail($id);
        $category->delete();
        return response()->json(['success' => true, 'message' => 'Kategori dihapus']);
    }

    public function updateProduct(Request $request, $id)
    {
        $product = Product::findOrFail($id);
        $request->validate([
            'category_id' => 'sometimes|exists:categories,id',
            'name' => 'sometimes|required|string|max:100',
            'price' => 'sometimes|numeric|min:0',
            'unit' => 'sometimes|string|max:20',
        ]);
        $product->update($request->only('category_id', 'name', 'price', 'unit'));
        return response()->json(['success' => true, 'message' => 'Layanan diperbarui', 'data' => $product]);
    }

    public function deleteProduct($id)
    {
        $product = Product::findOrFail($id);
        $product->delete();
        return response()->json(['success' => true, 'message' => 'Layanan dihapus']);
    }
}
