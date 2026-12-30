<?php

namespace App\Modules\OnlineOrdering\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class GuestPurchase extends Model
{
    protected $fillable = ['order_id', 'public_id', 'email', 'verified_at'];

    protected $hidden = ['email', 'email_key'];

    protected function casts(): array
    {
        return ['email' => 'encrypted', 'verified_at' => 'immutable_datetime'];
    }

    protected static function booted(): void
    {
        static::saving(function (self $purchase): void {
            if ($purchase->isDirty('email')) {
                $purchase->email_key = self::lookupKey($purchase->email);
            }
        });
    }

    public static function normalize(string $email): string
    {
        return Str::lower(trim($email));
    }

    public static function lookupKey(string $email): string
    {
        return hash_hmac('sha256', 'guest-purchase:'.self::normalize($email), config('app.key'));
    }
}
