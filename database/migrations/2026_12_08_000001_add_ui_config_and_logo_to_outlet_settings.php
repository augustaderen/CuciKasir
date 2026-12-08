<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('outlet_settings', function (Blueprint $table) {
            $table->longText('logo_data')->nullable()->after('outlet_name');
            $table->json('ui_config')->nullable()->after('operational_hours');
        });
    }

    public function down(): void
    {
        Schema::table('outlet_settings', function (Blueprint $table) {
            $table->dropColumn(['logo_data', 'ui_config']);
        });
    }
};
