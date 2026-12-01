<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\POSController;
use App\Http\Controllers\QueueController;
use App\Http\Controllers\CourierController;
use App\Http\Controllers\AdminController;

// Public Auth Endpoints
Route::prefix('auth')->group(function () {
    Route::post('login', [AuthController::class, 'login']);
});

// Protected Endpoints with JWT Authentication
Route::middleware(['auth:api'])->group(function () {
    
    // Auth Profile
    Route::prefix('auth')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
        Route::post('refresh', [AuthController::class, 'refresh']);
    });

    // Public for all authenticated (Products & Categories for POS)
    Route::get('products', [AdminController::class, 'listProducts']);
    Route::get('categories', [AdminController::class, 'listCategories']);

    // Kasir & Admin Scope (POS & Queue)
    Route::middleware(['role:admin,kasir'])->group(function () {
        // Customer Lookup with Cache
        Route::get('customers/lookup', [POSController::class, 'lookupCustomer']);
        
        // Checkout & Transactions
        Route::post('pos/checkout', [POSController::class, 'checkout']);
        Route::get('orders/{id}/receipt', [POSController::class, 'downloadReceipt']);
        
        // Queue Board & Deadline Monitoring
        Route::get('queue', [QueueController::class, 'index']);
        Route::patch('orders/{id}/status', [QueueController::class, 'updateStatus']);
        
        // Kasir assigns delivery to courier
        Route::post('deliveries/{id}/assign', [CourierController::class, 'claimOrAssign']);
        Route::get('deliveries/{id}/whatsapp-dispatch', [CourierController::class, 'dispatchWhatsApp']);
    });

    // Kurir Scope (Courier Management & Delivery Maps)
    Route::middleware(['role:admin,kurir'])->prefix('courier')->group(function () {
        Route::get('dashboard', [CourierController::class, 'dashboard']);
        Route::get('deliveries', [CourierController::class, 'myDeliveries']);
        Route::get('available', [CourierController::class, 'unassignedDeliveries']);
        Route::post('claim/{id}', [CourierController::class, 'claimOrAssign']);
        Route::post('deliver/{id}', [CourierController::class, 'markDelivered']);
        Route::get('history', [CourierController::class, 'history']);
    });

    // Admin Exclusive Scope (User, Master Data, Operational Dashboard)
    Route::middleware(['role:admin'])->prefix('admin')->group(function () {
        Route::get('dashboard', [AdminController::class, 'dashboard']);
        
        Route::get('users', [AdminController::class, 'listUsers']);
        Route::post('users', [AdminController::class, 'createUser']);
        
        Route::post('categories', [AdminController::class, 'createCategory']);
        Route::post('products', [AdminController::class, 'createProduct']);

        Route::get('settings', [AdminController::class, 'getSettings']);
        Route::put('settings', [AdminController::class, 'updateSettings']);
    });
});
