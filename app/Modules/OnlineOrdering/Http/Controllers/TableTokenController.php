<?php

namespace App\Modules\OnlineOrdering\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\TableToken;
use App\Modules\OnlineOrdering\Http\Requests\StoreTableTokenRequest;
use App\Modules\OnlineOrdering\Services\TableTokenService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class TableTokenController extends Controller
{
    public function __construct(
        private readonly TableTokenService $tokens,
    ) {}

    public function index(): Response
    {
        $tableTokens = $this->tokens->listTokens()->map(fn (TableToken $token): array => [
            'id' => $token->id,
            'table_number' => $token->table_number,
            'token' => $token->token,
            'public_url' => url("/order/{$token->token}"),
            'expires_at' => $token->expires_at->toIso8601String(),
            'is_active' => $token->is_active,
            'is_valid' => $token->isValid(),
        ]);

        return Inertia::render('modules/online-ordering/Tables', [
            'tableTokens' => $tableTokens,
        ]);
    }

    public function store(StoreTableTokenRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $this->tokens->createForTable(
            (int) $validated['table_number'],
            (int) $validated['valid_hours'],
        );

        return back()->with('success', 'Table order link generated successfully.');
    }

    public function toggle(TableToken $tableToken): RedirectResponse
    {
        $updated = $this->tokens->toggleActive($tableToken);
        $label = $updated->is_active ? 'enabled' : 'disabled';

        return back()->with('success', "Table {$updated->table_number} link {$label}.");
    }

    public function destroy(TableToken $tableToken): RedirectResponse
    {
        $this->tokens->delete($tableToken);

        return back()->with('success', 'Table order link deleted.');
    }
}
