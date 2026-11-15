<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('invoice_number')->unique();
            $table->foreignId('user_id')->constrained('users')->comment('Kasir/Admin creator');
            $table->foreignId('courier_id')->nullable()->constrained('users')->nullOnDelete()->comment('Assigned Courier');
            
            // Customer Details (No dedicated customer table, as per SOW constraints)
            $table->string('customer_name');
            $table->string('customer_phone')->index();
            $table->text('customer_address')->nullable();
            
            // Delivery & Maps Integration
            $table->enum('delivery_type', ['ambil_sendiri', 'antar_jemput'])->default('ambil_sendiri');
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->text('delivery_notes')->nullable();
            
            // Service & Status
            $table->enum('service_type', ['reguler', 'express'])->default('reguler');
            $table->enum('status', ['antrean', 'proses', 'selesai', 'diantar', 'diambil', 'batal'])->default('antrean')->index();
            $table->dateTime('deadline_at')->index();
            
            // Financials (Calculated entirely on backend)
            $table->decimal('subtotal', 12, 2)->default(0);
            $table->decimal('express_surcharge', 12, 2)->default(0);
            $table->decimal('delivery_fee', 12, 2)->default(0);
            $table->decimal('total_amount', 12, 2)->default(0);
            $table->enum('payment_status', ['belum_lunas', 'lunas'])->default('belum_lunas');
            
            // Notification tracking
            $table->timestamp('wa_initial_sent_at')->nullable();
            $table->timestamp('wa_ready_sent_at')->nullable();
            $table->timestamp('wa_picked_sent_at')->nullable();
            $table->timestamp('wa_reminder_sent_at')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
