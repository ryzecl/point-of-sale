<?php

namespace App\Modules\CashManagement\Services;

use App\Contracts\CashDrawerGateway;
use App\Modules\CashManagement\Models\CashMovement;
use App\Modules\CashManagement\Models\CashRegister;
use App\Modules\CashManagement\Models\CashShift;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CashDrawerService implements CashDrawerGateway
{
    private const REGISTER_ID = 1;

    public function currentShift(): ?CashShift
    {
        return CashShift::query()
            ->where('cash_register_id', self::REGISTER_ID)
            ->where('status', 'open')
            ->with(['opener', 'movements'])
            ->latest('opened_at')
            ->first();
    }

    public function requireOpenShiftId(): int
    {
        CashRegister::query()->whereKey(self::REGISTER_ID)->lockForUpdate()->firstOrFail();

        $shift = CashShift::query()
            ->where('cash_register_id', self::REGISTER_ID)
            ->where('status', 'open')
            ->lockForUpdate()
            ->first();

        if (! $shift) {
            throw ValidationException::withMessages([
                'paymentMethod' => 'Buka shift kas sebelum menerima pembayaran tunai.',
            ]);
        }

        return (int) $shift->getKey();
    }

    public function openShift(int $userId, float $openingAmount, ?string $note = null): CashShift
    {
        return DB::transaction(function () use ($userId, $openingAmount, $note): CashShift {
            $register = CashRegister::query()->whereKey(self::REGISTER_ID)->lockForUpdate()->firstOrFail();

            $openShiftExists = $register->shifts()->where('status', 'open')->exists();

            if ($openShiftExists) {
                throw ValidationException::withMessages([
                    'opening_amount' => 'Register sudah memiliki shift yang masih terbuka.',
                ]);
            }

            return $register->shifts()->create([
                'opened_by' => $userId,
                'status' => 'open',
                'opening_amount' => $openingAmount,
                'opening_note' => $note,
                'opened_at' => now(),
            ]);
        });
    }

    public function recordCashSale(int $shiftId, int $orderId, float $amount, int $userId): void
    {
        CashRegister::query()->whereKey(self::REGISTER_ID)->lockForUpdate()->firstOrFail();
        $shift = CashShift::query()->lockForUpdate()->findOrFail($shiftId);

        if ((int) $shift->cash_register_id !== self::REGISTER_ID || $shift->status !== 'open') {
            throw ValidationException::withMessages([
                'paymentMethod' => 'Shift kas sudah ditutup. Buka shift baru sebelum menerima uang tunai.',
            ]);
        }

        CashMovement::query()->firstOrCreate(
            ['source_key' => "order:{$orderId}:cash-sale"],
            [
                'cash_shift_id' => $shiftId,
                'order_id' => $orderId,
                'performed_by' => $userId,
                'type' => 'sale',
                'amount' => $amount,
                'reason' => 'Pembayaran tunai order',
            ],
        );
    }

    public function recordManualMovement(int $userId, string $type, float $amount, string $reason): CashMovement
    {
        return DB::transaction(function () use ($userId, $type, $amount, $reason): CashMovement {
            $shiftId = $this->requireOpenShiftId();

            return CashMovement::query()->create([
                'cash_shift_id' => $shiftId,
                'performed_by' => $userId,
                'type' => $type,
                'amount' => $amount,
                'reason' => $reason,
            ]);
        });
    }

    public function closeShift(int $shiftId, int $userId, float $countedAmount, ?string $note = null): CashShift
    {
        return DB::transaction(function () use ($shiftId, $userId, $countedAmount, $note): CashShift {
            CashRegister::query()->whereKey(self::REGISTER_ID)->lockForUpdate()->firstOrFail();
            $shift = CashShift::query()->whereKey($shiftId)->lockForUpdate()->firstOrFail();

            if ((int) $shift->cash_register_id !== self::REGISTER_ID || $shift->status !== 'open') {
                throw ValidationException::withMessages([
                    'counted_amount' => 'Shift ini sudah ditutup atau tidak aktif.',
                ]);
            }

            $expectedAmount = $this->calculateExpectedCash($shift);
            $variance = round($countedAmount - $expectedAmount, 2);

            if ($variance !== 0.0 && trim((string) $note) === '') {
                throw ValidationException::withMessages([
                    'closing_note' => 'Catatan wajib diisi jika kas fisik berbeda dari kas yang diharapkan.',
                ]);
            }

            $shift->update([
                'status' => 'closed',
                'closed_by' => $userId,
                'expected_amount' => $expectedAmount,
                'counted_amount' => $countedAmount,
                'variance' => $variance,
                'closing_note' => $note,
                'closed_at' => now(),
            ]);

            return $shift->fresh(['opener', 'closer', 'movements']);
        });
    }

    public function calculateExpectedCash(CashShift $shift): float
    {
        $inflow = (float) $shift->movements()
            ->whereIn('type', ['sale', 'pay_in'])
            ->sum('amount');
        $outflow = (float) $shift->movements()
            ->whereIn('type', ['pay_out', 'refund'])
            ->sum('amount');

        return round((float) $shift->opening_amount + $inflow - $outflow, 2);
    }
}
