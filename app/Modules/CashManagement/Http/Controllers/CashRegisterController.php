<?php

namespace App\Modules\CashManagement\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\CashManagement\Http\Requests\CloseCashShiftRequest;
use App\Modules\CashManagement\Http\Requests\OpenCashShiftRequest;
use App\Modules\CashManagement\Http\Requests\StoreCashMovementRequest;
use App\Modules\CashManagement\Models\CashRegister;
use App\Modules\CashManagement\Models\CashShift;
use App\Modules\CashManagement\Services\CashDrawerService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class CashRegisterController extends Controller
{
    public function __construct(
        private readonly CashDrawerService $cashDrawer,
    ) {}

    public function index(): Response
    {
        $register = CashRegister::query()->findOrFail(1);
        $currentShift = $this->cashDrawer->currentShift();
        $recentShifts = CashShift::query()
            ->where('cash_register_id', $register->id)
            ->where('status', 'closed')
            ->with(['opener', 'closer'])
            ->latest('closed_at')
            ->limit(20)
            ->get();
        $todayClosedShifts = CashShift::query()
            ->where('cash_register_id', $register->id)
            ->where('status', 'closed')
            ->whereDate('closed_at', now()->toDateString())
            ->with('movements')
            ->get();
        $todayMovements = $todayClosedShifts->flatMap->movements;

        return Inertia::render('CashManagement::Index', [
            'register' => ['id' => $register->id, 'name' => $register->name],
            'currentShift' => $currentShift ? [
                'id' => $currentShift->id,
                'openingAmount' => (float) $currentShift->opening_amount,
                'expectedAmount' => $this->cashDrawer->calculateExpectedCash($currentShift),
                'openedAt' => $currentShift->opened_at->toISOString(),
                'openerName' => $currentShift->opener?->name ?? 'Akun dihapus',
                'openingNote' => $currentShift->opening_note,
                'movements' => $currentShift->movements
                    ->sortByDesc('created_at')
                    ->take(20)
                    ->map(static fn ($movement): array => [
                        'id' => $movement->id,
                        'type' => $movement->type,
                        'amount' => (float) $movement->amount,
                        'reason' => $movement->reason,
                        'createdAt' => $movement->created_at->toISOString(),
                    ])
                    ->values(),
            ] : null,
            'recentShifts' => $recentShifts->map(static fn (CashShift $shift): array => [
                'id' => $shift->id,
                'openingAmount' => (float) $shift->opening_amount,
                'expectedAmount' => (float) $shift->expected_amount,
                'countedAmount' => (float) $shift->counted_amount,
                'variance' => (float) $shift->variance,
                'openedAt' => $shift->opened_at->toISOString(),
                'closedAt' => $shift->closed_at?->toISOString(),
                'openerName' => $shift->opener?->name ?? 'Akun dihapus',
                'closerName' => $shift->closer?->name ?? 'Akun dihapus',
                'closingNote' => $shift->closing_note,
            ]),
            'dailySummary' => [
                'closedShifts' => $todayClosedShifts->count(),
                'cashSales' => (float) $todayMovements->where('type', 'sale')->sum('amount'),
                'cashIn' => (float) $todayMovements->where('type', 'pay_in')->sum('amount'),
                'cashOut' => (float) $todayMovements->whereIn('type', ['pay_out', 'refund'])->sum('amount'),
                'cashOver' => (float) $todayClosedShifts->filter(static fn (CashShift $shift): bool => (float) $shift->variance > 0)->sum('variance'),
                'cashShort' => (float) $todayClosedShifts->filter(static fn (CashShift $shift): bool => (float) $shift->variance < 0)->sum(static fn (CashShift $shift): float => abs((float) $shift->variance)),
            ],
        ]);
    }

    public function open(OpenCashShiftRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $this->cashDrawer->openShift(
            (int) $request->user()->getKey(),
            (float) $validated['opening_amount'],
            $validated['opening_note'] ?? null,
        );

        return back()->with('success', 'Shift kas dibuka. Pastikan saldo awal sesuai uang fisik di laci.');
    }

    public function movement(StoreCashMovementRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $this->cashDrawer->recordManualMovement(
            (int) $request->user()->getKey(),
            $validated['type'],
            (float) $validated['amount'],
            $validated['reason'],
        );

        return back()->with('success', 'Pergerakan kas dicatat.');
    }

    public function close(CloseCashShiftRequest $request, CashShift $shift): RedirectResponse
    {
        $validated = $request->validated();
        $closedShift = $this->cashDrawer->closeShift(
            (int) $shift->getKey(),
            (int) $request->user()->getKey(),
            (float) $validated['counted_amount'],
            $validated['closing_note'] ?? null,
        );

        $variance = (float) $closedShift->variance;
        $message = $variance === 0.0
            ? 'Shift ditutup. Kas fisik cocok dengan kas yang diharapkan.'
            : 'Shift ditutup dengan selisih '.number_format(abs($variance), 0, ',', '.').' rupiah.';

        return back()->with('success', $message);
    }
}
