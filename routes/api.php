<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\POSController;
use App\Http\Controllers\QueueController;
use App\Http\Controllers\CourierController;
use App\Http\Controllers\AdminController;

// [Rate Limiting - Backend] Batasi request auth publik maksimal ... kali per ... menit lewat middleware `throttle`.
// Jika melewati batas, server otomatis menolak dengan HTTP 429 (ditangkap oleh frontend di `admin/auth.jsx`, `Login.jsx`, dan `LoginModal.jsx`).
Route::prefix('auth')->group(function () {
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:2,1');
    Route::post('cashier-login', [AuthController::class, 'cashierLogin'])->middleware('throttle:2,1');
    Route::post('register', [AuthController::class, 'register'])->middleware('throttle:2,1');
    Route::post('forgot-password', [AuthController::class, 'sendResetCode'])->middleware('throttle:2,1');
    Route::post('reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:2,1');
});

// Protected Endpoints with JWT Authentication (2-Role: Admin & Kasir)
Route::middleware(['auth:api'])->group(function () {

    // Auth Profile
    Route::prefix('auth')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
        Route::post('refresh', [AuthController::class, 'refresh']);
    });

    // Public for all authenticated (Services, Categories, Settings & Couriers for POS)
    Route::get('services', [AdminController::class, 'listProducts']);
    Route::get('products', [AdminController::class, 'listProducts']); // backward-compatible alias
    Route::get('categories', [AdminController::class, 'listCategories']);
    Route::get('settings', [AdminController::class, 'getSettings']);
    Route::get('couriers', [CourierController::class, 'listCouriers']);

    // Kasir & Admin Scope (POS, Orders, Queue, & External Courier Dispatch)
    Route::middleware(['role:admin,kasir'])->group(function () {
        // Customer Lookup with Cache
        Route::get('customers/lookup', [POSController::class, 'lookupCustomer']);

        // Orders, Checkout & Receipt PDF
        Route::get('orders', [POSController::class, 'listOrders']);
        Route::post('orders', [POSController::class, 'checkout']);
        Route::put('orders/{id}', [POSController::class, 'updateOrder']);
        Route::patch('orders/{id}', [POSController::class, 'updateOrder']);
        Route::post('pos/checkout', [POSController::class, 'checkout']); // backward-compatible alias
        Route::get('orders/{id}/receipt', [POSController::class, 'downloadReceipt']);
        Route::get('orders/{id}/receipt-wa', [POSController::class, 'sendReceiptWhatsApp']);

        // Queue Board & Status Updates
        Route::get('queue', [QueueController::class, 'index']);
        Route::patch('orders/{id}/status', [QueueController::class, 'updateStatus']);

        // External Courier Dispatch via WhatsApp Click-to-Chat & Google Maps URL (Zero API Cost)
        Route::patch('orders/{id}/assign-courier', [CourierController::class, 'assignCourier']);
        Route::post('deliveries/{id}/whatsapp-dispatch', [CourierController::class, 'dispatchWhatsApp']);
        Route::post('deliveries/{id}/proof', [CourierController::class, 'uploadProof']);
        Route::get('deliveries/{id}/proof', [CourierController::class, 'getProof']);
    });

    // Admin Exclusive Scope (User, Master Data, Settings, Operational Dashboard)
    Route::middleware(['role:admin'])->prefix('admin')->group(function () {
        Route::get('dashboard', [AdminController::class, 'dashboard']);

        Route::get('users', [AdminController::class, 'listUsers']);
        Route::post('users', [AdminController::class, 'createUser']);
        Route::patch('users/{id}', [AdminController::class, 'updateUser']);
        Route::delete('users/{id}', [AdminController::class, 'deleteUser']);

        Route::post('categories', [AdminController::class, 'createCategory']);
        Route::put('categories/{id}', [AdminController::class, 'updateCategory']);
        Route::delete('categories/{id}', [AdminController::class, 'deleteCategory']);

        Route::post('services', [AdminController::class, 'createProduct']);
        Route::put('services/{id}', [AdminController::class, 'updateProduct']);
        Route::patch('services/{id}', [AdminController::class, 'updateProduct']);
        Route::delete('services/{id}', [AdminController::class, 'deleteProduct']);

        Route::get('settings', [AdminController::class, 'getSettings']);
        Route::put('settings', [AdminController::class, 'updateSettings']);
        Route::post('settings/logo', [AdminController::class, 'uploadLogo']);
    });
});
