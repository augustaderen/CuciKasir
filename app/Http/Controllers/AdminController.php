<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Category;
use App\Models\Product;
use App\Models\Order;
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
            'data' => User::select('id', 'name', 'email', 'phone', 'role', 'created_at')->get(),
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

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'phone' => $request->phone,
            'password' => Hash::make($request->password),
            'role' => $request->role,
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
}
