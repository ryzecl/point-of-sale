<?php

namespace App\Modules\OnlineOrdering\Models;

use Illuminate\Database\Eloquent\Model;

class TableToken extends Model
{
    protected $table = 'table_tokens';

    protected $fillable = [
        'table_number',
        'token',
        'expires_at',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }

    public function isValid(): bool
    {
        return $this->is_active && ($this->expires_at === null || $this->expires_at->isFuture());
    }

    public static function findValidToken(string $token): ?self
    {
        return static::where('token', $token)
            ->where('is_active', true)
            ->where(function ($query): void {
                $query->whereNull('expires_at')
                    ->orWhere('expires_at', '>', now());
            })
            ->first();
    }
}
