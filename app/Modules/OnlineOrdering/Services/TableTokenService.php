<?php

namespace App\Modules\OnlineOrdering\Services;

use App\Models\TableToken;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Str;

class TableTokenService
{
    /**
     * @return Collection<int, TableToken>
     */
    public function listTokens(): Collection
    {
        return TableToken::query()
            ->orderBy('table_number')
            ->orderByDesc('id')
            ->get();
    }

    public function createForTable(int $tableNumber, int $validHours = 24): TableToken
    {
        do {
            $token = Str::random(32);
        } while (TableToken::where('token', $token)->exists());

        return TableToken::create([
            'table_number' => $tableNumber,
            'token' => $token,
            'expires_at' => now()->addHours(max(1, $validHours)),
            'is_active' => true,
        ]);
    }

    public function toggleActive(TableToken $tableToken): TableToken
    {
        $tableToken->update(['is_active' => ! $tableToken->is_active]);

        return $tableToken->refresh();
    }

    public function delete(TableToken $tableToken): void
    {
        $tableToken->delete();
    }

    public function resolveValidToken(string $token): ?TableToken
    {
        return TableToken::findValidToken($token);
    }
}
