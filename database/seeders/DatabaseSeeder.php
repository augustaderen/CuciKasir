<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Category;
use App\Models\Product;
use App\Models\OutletSetting;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Users for each role
        User::create([
            'name' => 'Owner Cahaya Laundry',
            'email' => 'admin@cahayalaundry.com',
            'phone' => '081234567890',
            'password' => Hash::make('password123'),
            'role' => 'admin',
        ]);

        User::create([
            'name' => 'Kasir Utama',
            'email' => 'kasir@cahayalaundry.com',
            'phone' => '081234567891',
            'password' => Hash::make('password123'),
            'role' => 'kasir',
            'cashier_code' => 'KSR-8492',
        ]);

        User::create([
            'name' => 'Kurir Express',
            'email' => 'kurir@cahayalaundry.com',
            'phone' => '081234567892',
            'password' => Hash::make('password123'),
            'role' => 'kurir',
        ]);

        // 2. Categories
        $catKiloan = Category::create(['name' => 'Cuci Kiloan', 'type' => 'jasa']);
        $catSatuan = Category::create(['name' => 'Cuci Satuan', 'type' => 'jasa']);
        $catPerlengkapan = Category::create(['name' => 'Produk & Pewangi', 'type' => 'barang']);

        // 3. Products
        Product::create([
            'category_id' => $catKiloan->id,
            'name' => 'Cuci Komplit Reguler (Cuci + Setrika)',
            'price' => 7000,
            'unit' => 'kg',
        ]);

        Product::create([
            'category_id' => $catKiloan->id,
            'name' => 'Cuci Kering Saja (Tanpa Setrika)',
            'price' => 5000,
            'unit' => 'kg',
        ]);

        Product::create([
            'category_id' => $catKiloan->id,
            'name' => 'Setrika Saja',
            'price' => 4500,
            'unit' => 'kg',
        ]);

        Product::create([
            'category_id' => $catSatuan->id,
            'name' => 'Bed Cover Besar',
            'price' => 25000,
            'unit' => 'pcs',
        ]);

        Product::create([
            'category_id' => $catSatuan->id,
            'name' => 'Jas Formal',
            'price' => 30000,
            'unit' => 'pcs',
        ]);

        Product::create([
            'category_id' => $catPerlengkapan->id,
            'name' => 'Parfum Laundry Botol 250ml',
            'price' => 15000,
            'unit' => 'pcs',
        ]);

        // 4. Default Outlet Settings
        OutletSetting::create([
            'outlet_name' => 'Cahaya Laundry',
            'outlet_address' => 'Jl. Surya Utama No. 45, Jebres, Surakarta',
            'outlet_phone' => '081234567890',
            'receipt_footer' => 'Klaim cucian maksimal 3 hari sejak nota diterbitkan dengan membawa struk fisik/digital ini.',
            'delivery_enabled' => true,
            'max_delivery_radius_km' => 5.00,
            'default_courier_wa' => '081234567892',
            'operational_hours' => '07:00 - 21:00 WIB',
        ]);
    }
}
