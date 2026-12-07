<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;

class BackendCoreTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_login_and_jwt_generation()
    {
        $response = $this->postJson('/api/auth/login', [
            'email' => 'admin@cahayalaundry.com',
            'password' => 'password123',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'access_token',
                'token_type',
                'expires_in',
                'user' => ['id', 'name', 'email', 'role'],
            ]);
    }

    public function test_role_based_access_control()
    {
        // Login as Kasir (2-Role Login: Admin & Kasir)
        $loginRes = $this->postJson('/api/auth/login', [
            'email' => 'kasir@cahayalaundry.com',
            'password' => 'password123',
        ]);
        $token = $loginRes->json('access_token');

        // Kasir should be FORBIDDEN (403) from accessing admin routes
        $adminRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/admin/users');

        $adminRes->assertStatus(403);

        // Kasir should be ALLOWED on services and orders routes
        $servicesRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/services');

        $servicesRes->assertStatus(200);
    }

    public function test_pos_checkout_calculation_on_backend()
    {
        // Login as Kasir
        $loginRes = $this->postJson('/api/auth/login', [
            'email' => 'kasir@cahayalaundry.com',
            'password' => 'password123',
        ]);
        $token = $loginRes->json('access_token');

        $product = Product::first();

        $checkoutData = [
            'customer_name' => 'Budi Santoso',
            'customer_phone' => '081299998888',
            'customer_address' => 'Jl. Slamet Riyadi No. 12, Solo',
            'delivery_type' => 'antar_jemput',
            'latitude' => -7.5600,
            'longitude' => 110.8200,
            'service_type' => 'express',
            'payment_status' => 'belum_lunas',
            'items' => [
                [
                    'product_id' => $product->id,
                    'quantity' => 2.50, // 2.5 kg decimal
                ]
            ],
        ];

        $res = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/pos/checkout', $checkoutData);

        $res->assertStatus(201);

        $order = $res->json('data');
        $expectedSubtotal = round(2.50 * (float)$product->price, 2);
        $expectedSurcharge = round($expectedSubtotal * 0.5, 2);
        $expectedDelivery = 10000.00;
        $expectedTotal = $expectedSubtotal + $expectedSurcharge + $expectedDelivery;

        $this->assertEquals($expectedSubtotal, (float)$order['subtotal']);
        $this->assertEquals($expectedSurcharge, (float)$order['express_surcharge']);
        $this->assertEquals($expectedDelivery, (float)$order['delivery_fee']);
        $this->assertEquals($expectedTotal, (float)$order['total_amount']);

        // Verify Customer Lookup immediately finds Budi without separate customer table
        $lookupRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/customers/lookup?phone=081299998888');

        $lookupRes->assertStatus(200)
            ->assertJsonPath('data.customer_name', 'Budi Santoso');

        // Test Download / Stream Receipt PDF (RF-01.17, UC-04)
        $receiptRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->get('/api/orders/' . $order['id'] . '/receipt');

        $receiptRes->assertStatus(200);
        $this->assertEquals('application/pdf', $receiptRes->headers->get('Content-Type'));
        $this->assertStringContainsString('attachment;', $receiptRes->headers->get('Content-Disposition'));
        $this->assertStringContainsString('Nota-', $receiptRes->headers->get('Content-Disposition'));

        // Test Stream Receipt PDF (Preview Modal)
        $streamRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->get('/api/orders/' . $order['id'] . '/receipt?mode=stream');

        $streamRes->assertStatus(200);
        $this->assertEquals('application/pdf', $streamRes->headers->get('Content-Type'));
        $this->assertStringContainsString('inline;', $streamRes->headers->get('Content-Disposition'));
        $this->assertStringContainsString('Nota-', $streamRes->headers->get('Content-Disposition'));

        // Test WhatsApp Click-to-Chat & Google Maps Dispatch URL (RF-05, UC-05)
        $dispatchRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/deliveries/' . $order['id'] . '/whatsapp-dispatch');

        $dispatchRes->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'message',
                'data' => ['whatsapp_url', 'maps_url', 'message_text', 'order_status'],
            ])
            ->assertJsonPath('data.order_status', 'diantar');

        $this->assertStringStartsWith('https://api.whatsapp.com/send?phone=62', $dispatchRes->json('data.whatsapp_url'));
        $this->assertStringStartsWith('https://www.google.com/maps/dir/?api=1&destination=-7.56,110.82', $dispatchRes->json('data.maps_url'));
        $this->assertStringContainsString($order['invoice_number'], $dispatchRes->json('data.message_text'));
    }

    public function test_admin_can_get_and_update_outlet_settings()
    {
        $loginRes = $this->postJson('/api/auth/login', [
            'email' => 'admin@cahayalaundry.com',
            'password' => 'password123',
        ]);
        $token = $loginRes->json('access_token');

        $getRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/admin/settings');

        $getRes->assertStatus(200)
            ->assertJsonPath('data.outlet_name', 'Cahaya Laundry');

        $putRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->putJson('/api/admin/settings', [
                'max_delivery_radius_km' => 8.5,
                'default_courier_wa' => '081200001111',
                'delivery_enabled' => true,
            ]);

        $putRes->assertStatus(200)
            ->assertJsonPath('data.max_delivery_radius_km', 8.5)
            ->assertJsonPath('data.default_courier_wa', '081200001111');
    }

    public function test_pos_rejects_non_numeric_phone_and_insufficient_payment()
    {
        $loginRes = $this->postJson('/api/auth/login', [
            'email' => 'kasir@cahayalaundry.com',
            'password' => 'password123',
        ]);
        $token = $loginRes->json('access_token');
        $product = Product::first();

        // 1. Non-numeric phone should fail (Poin 2)
        $badPhoneRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/orders', [
                'customer_name' => 'Siti',
                'customer_phone' => '0812abc999',
                'delivery_type' => 'ambil_sendiri',
                'service_type' => 'reguler',
                'payment_status' => 'lunas',
                'items' => [['product_id' => $product->id, 'quantity' => 2]],
            ]);
        $badPhoneRes->assertStatus(422);

        // 2. Insufficient paid_amount for lunas should fail (Poin 11)
        $shortPayRes = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/orders', [
                'customer_name' => 'Siti',
                'customer_phone' => '081234567899',
                'delivery_type' => 'ambil_sendiri',
                'service_type' => 'reguler',
                'payment_status' => 'lunas',
                'paid_amount' => 1000,
                'items' => [['product_id' => $product->id, 'quantity' => 2]],
            ]);
        $shortPayRes->assertStatus(422)
            ->assertJsonStructure(['success', 'message', 'shortfall']);
    }

    public function test_admin_can_reset_password_via_email_otp_code()
    {
        $sendRes = $this->postJson('/api/auth/forgot-password', [
            'email' => 'admin@cahayalaundry.com',
        ]);

        $sendRes->assertStatus(200)
            ->assertJsonPath('success', true);

        $code = \Illuminate\Support\Facades\DB::table('password_reset_codes')
            ->where('email', 'admin@cahayalaundry.com')
            ->value('code');

        $this->assertNotNull($code);
        $this->assertEquals(6, strlen($code));

        $resetRes = $this->postJson('/api/auth/reset-password', [
            'email' => 'admin@cahayalaundry.com',
            'code' => $code,
            'password' => 'newpass123',
            'password_confirmation' => 'newpass123',
        ]);

        $resetRes->assertStatus(200)
            ->assertJsonPath('success', true);

        $loginRes = $this->postJson('/api/auth/login', [
            'email' => 'admin@cahayalaundry.com',
            'password' => 'newpass123',
        ]);

        $loginRes->assertStatus(200)
            ->assertJsonStructure(['access_token']);
    }
}
