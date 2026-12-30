<?php

namespace App\Modules\OnlineOrdering\Services;

use App\Modules\OnlineOrdering\Models\TableToken;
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

    public function createForTable(int $tableNumber, ?int $validHours = null): TableToken
    {
        return TableToken::create([
            'table_number' => $tableNumber,
            'token' => $this->generateUniqueToken(),
            'expires_at' => $validHours === null ? null : now()->addHours(max(1, $validHours)),
            'is_active' => true,
        ]);
    }

    public function regenerate(TableToken $tableToken): TableToken
    {
        $tableToken->update([
            'token' => $this->generateUniqueToken(),
            'is_active' => true,
        ]);

        return $tableToken->refresh();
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

    private function generateUniqueToken(): string
    {
        do {
            $token = Str::random(32);
        } while (TableToken::where('token', $token)->exists());

        return $token;
    }
}
