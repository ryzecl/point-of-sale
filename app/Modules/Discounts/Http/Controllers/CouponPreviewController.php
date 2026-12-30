<?php

namespace App\Modules\Discounts\Http\Controllers;

use App\Contracts\AppSettingsStore;
use App\Contracts\CatalogGateway;
use App\Contracts\DiscountGateway;
use App\Enums\PermissionName;
use App\Http\Controllers\Controller;
use App\Modules\Discounts\Http\Requests\PreviewCouponRequest;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Http\JsonResponse;

class CouponPreviewController extends Controller
{
    public function __invoke(
        PreviewCouponRequest $request,
        CatalogGateway $catalog,
        AppSettingsStore $settings,
        DiscountGateway $discounts,
        ModuleRegistry $modules,
    ): JsonResponse {
        $validated = $request->validated();
        $channel = (string) $validated['channel'];

        if ($channel === 'cashier' && ! $request->user()?->can(PermissionName::POS_ACCESS->value)) {
            abort(403);
        }

        if ($channel === 'online_ordering' && ! $modules->isEnabled('online_ordering')) {
            abort(404);
        }

        $cart = $validated['cart'];
        $itemIds = array_values(array_unique(array_map(
            static fn (array $line): int => (int) $line['id'],
            $cart,
        )));

        $itemsById = [];

        foreach ($catalog->findActiveItemsByIds($itemIds) as $item) {
            $itemsById[$item->id] = $item;
        }

        $subtotal = 0.0;

        foreach ($cart as $line) {
            $itemId = (int) $line['id'];

            if (! isset($itemsById[$itemId])) {
                return response()->json([
                    'valid' => false,
                    'message' => 'One or more items in your cart are unavailable.',
                ], 422);
            }

            $subtotal += $itemsById[$itemId]->price * (int) $line['quantity'];
        }

        $preview = $discounts->previewCoupon((string) $validated['code'], $subtotal, $channel);

        if (! $preview->valid) {
            return response()->json([
                'valid' => false,
                'message' => $preview->message,
            ], 422);
        }

        $taxSettings = $settings->getTaxAndOrderSettings();
        $taxRate = (float) $taxSettings['tax_rate_decimal'];
        $taxable = max(0.0, $subtotal - $preview->discountAmount);
        $taxAmount = round($taxable * $taxRate, 2);
        $grandTotal = round($taxable + $taxAmount, 2);

        return response()->json([
            ...$preview->toArray(),
            'subtotal' => $subtotal,
            'taxAmount' => $taxAmount,
            'grandTotal' => $grandTotal,
        ]);
    }
}
