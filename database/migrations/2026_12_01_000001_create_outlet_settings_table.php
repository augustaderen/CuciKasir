<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('outlet_settings', function (Blueprint $table) {
            $table->id();
            $table->string('outlet_name')->default('Cahaya Laundry');
            $table->text('outlet_address')->nullable();
            $table->string('outlet_phone', 30)->nullable();
            $table->text('receipt_footer')->nullable();
            $table->boolean('delivery_enabled')->default(true);
            $table->decimal('max_delivery_radius_km', 5, 2)->default(5.00);
            $table->string('default_courier_wa', 30)->nullable();
            $table->string('operational_hours')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('outlet_settings');
    }
};
