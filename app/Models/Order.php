<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'invoice_number',
        'user_id',
        'courier_id',
        'customer_id',
        'customer_name',
        'customer_phone',
        'customer_address',
        'delivery_type',
        'latitude',
        'longitude',
        'delivery_notes',
        'service_type',
        'status',
        'deadline_at',
        'subtotal',
        'express_surcharge',
        'delivery_fee',
        'total_amount',
        'payment_status',
        'wa_initial_sent_at',
        'wa_ready_sent_at',
        'wa_picked_sent_at',
        'wa_reminder_sent_at',
    ];

    protected $casts = [
        'deadline_at' => 'datetime',
        'wa_initial_sent_at' => 'datetime',
        'wa_ready_sent_at' => 'datetime',
        'wa_picked_sent_at' => 'datetime',
        'wa_reminder_sent_at' => 'datetime',
        'subtotal' => 'decimal:2',
        'express_surcharge' => 'decimal:2',
        'delivery_fee' => 'decimal:2',
        'total_amount' => 'decimal:2',
        'latitude' => 'decimal:7',
        'longitude' => 'decimal:7',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function courier()
    {
        return $this->belongsTo(User::class, 'courier_id');
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function items()
    {
        return $this->hasMany(OrderItem::class);
    }
}
