<?php

namespace App\Modules\Discounts\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Modules\Discounts\Http\Requests\StoreCouponRequest;
use App\Modules\Discounts\Http\Resources\CouponResource;
use App\Modules\Discounts\Models\Coupon;
use App\Modules\Discounts\Services\CouponService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CouponController extends Controller
{
    public function __construct(
        private readonly CouponService $couponService,
    ) {}

    public function index(Request $request): Response
    {
        $perPage = $request->integer('perPage', 15);
        $filters = $request->only(['search', 'status', 'channel', 'perPage']);

        $query = $this->couponService
            ->applyFilters(Coupon::query(), $filters)
            ->latest('id');

        return Inertia::render('Discounts::admin/Index', [
            'coupons' => CouponResource::collection($query->paginate($perPage)->withQueryString()),
            'stats' => $this->couponService->getStats(),
            'filters' => $filters,
        ]);
    }

    public function store(StoreCouponRequest $request): RedirectResponse
    {
        $data = $this->normalizePayload($request->validated());

        Coupon::query()->create($data);

        return back()->with('success', "Coupon {$data['code']} created successfully.");
    }

    public function update(StoreCouponRequest $request, Coupon $coupon): RedirectResponse
    {
        $data = $this->normalizePayload($request->validated());

        $coupon->update($data);

        return back()->with('success', "Coupon {$coupon->code} updated successfully.");
    }

    public function toggle(Coupon $coupon): RedirectResponse
    {
        $nextState = ! $coupon->is_active;
        $coupon->update(['is_active' => $nextState]);

        $label = $nextState ? 'activated' : 'disabled';

        return back()->with('success', "Coupon {$coupon->code} {$label}.");
    }

    public function destroy(Coupon $coupon): RedirectResponse
    {
        $code = $coupon->code;

        if ($coupon->redemptions()->exists()) {
            $coupon->delete();
        } else {
            $coupon->forceDelete();
        }

        return back()->with('success', "Coupon {$code} deleted.");
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    private function normalizePayload(array $validated): array
    {
        if (($validated['type'] ?? null) === Coupon::TYPE_FIXED) {
            $validated['max_discount'] = null;
        }

        if (isset($validated['min_order_amount']) && (float) $validated['min_order_amount'] <= 0) {
            $validated['min_order_amount'] = null;
        }

        $validated['is_active'] = (bool) ($validated['is_active'] ?? true);

        return $validated;
    }
}
