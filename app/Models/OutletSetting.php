<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class OutletSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'outlet_name',
        'logo_data',
        'outlet_address',
        'outlet_phone',
        'receipt_footer',
        'delivery_enabled',
        'max_delivery_radius_km',
        'default_courier_wa',
        'operational_hours',
        'ui_config',
    ];

    protected $casts = [
        'delivery_enabled' => 'boolean',
        'max_delivery_radius_km' => 'float',
        'ui_config' => 'array',
    ];
}
