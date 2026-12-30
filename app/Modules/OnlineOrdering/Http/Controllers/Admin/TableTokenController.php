<?php

namespace App\Modules\OnlineOrdering\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Modules\OnlineOrdering\Http\Requests\StoreTableTokenRequest;
use App\Modules\OnlineOrdering\Models\TableToken;
use App\Modules\OnlineOrdering\Services\StorePinService;
use App\Modules\OnlineOrdering\Services\TableTokenService;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class TableTokenController extends Controller
{
    public function __construct(
        private readonly TableTokenService $tokens,
        private readonly StorePinService $storePin,
        private readonly ModuleRegistry $modules,
    ) {}

    public function index(): Response
    {
        $tableTokens = $this->tokens->listTokens()->map(fn (TableToken $token): array => [
            'id' => $token->id,
            'table_number' => $token->table_number,
            'token' => $token->token,
            'public_url' => url("/order/{$token->token}"),
            'expires_at' => $token->expires_at?->toIso8601String(),
            'is_permanent' => $token->expires_at === null,
            'is_active' => $token->is_active,
            'is_valid' => $token->isValid(),
        ]);

        return Inertia::render('OnlineOrdering::admin/tables/Index', [
            'tableTokens' => $tableTokens,
            'storePin' => [
                'code' => $this->storePin->getTodayPin(),
                'required' => $this->modules->getOptionBool('online_ordering', 'require_table_pin', false),
            ],
        ]);
    }

    public function store(StoreTableTokenRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $isPermanent = $request->boolean('is_permanent', true);

        $this->tokens->createForTable(
            (int) $validated['table_number'],
            $isPermanent ? null : (int) $validated['valid_hours'],
        );

        return back()->with('success', 'Table QR link generated successfully.');
    }

    public function regenerate(TableToken $tableToken): RedirectResponse
    {
        $updated = $this->tokens->regenerate($tableToken);

        return back()->with('success', "Table {$updated->table_number} QR token regenerated.");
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

    public function rotatePin(): RedirectResponse
    {
        $this->storePin->rotate();

        return back()->with('success', 'Daily store PIN rotated.');
    }
}
