<?php

namespace App\Modules\OnlineOrdering\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\ItemResource;
use App\Models\Category;
use App\Models\Item;
use App\Models\User;
use App\Modules\OnlineOrdering\Http\Requests\StorePublicOrderRequest;
use App\Modules\OnlineOrdering\Services\TableTokenService;
use App\Services\OrderService;
use App\Services\Payment\PaymentGatewayManager;
use App\Services\SettingService;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PublicMenuController extends Controller
{
    public function __construct(
        private readonly TableTokenService $tokens,
        private readonly OrderService $orderService,
        private readonly SettingService $settings,
        private readonly PaymentGatewayManager $paymentGatewayManager,
        private readonly ModuleRegistry $modules,
    ) {}

    public function show(string $token): Response
    {
        $tableToken = $this->tokens->resolveValidToken($token);

        if (! $tableToken) {
            return Inertia::render('modules/online-ordering/PublicMenu', [
                'tokenValid' => false,
                'token' => $token,
                'tableNumber' => null,
                'items' => [],
                'categories' => [],
                'taxSettings' => $this->settings->getTaxAndOrderSettings(),
                'paymentConfig' => $this->paymentGatewayManager->driver()->getClientConfig(),
                'paymentAvailability' => $this->settings->getPaymentSettingsPublic(),
                'requireStorePin' => false,
            ]);
        }

        $items = Item::query()
            ->with('category')
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        return Inertia::render('modules/online-ordering/PublicMenu', [
            'tokenValid' => true,
            'token' => $tableToken->token,
            'tableNumber' => $tableToken->table_number,
            'items' => ItemResource::collection($items),
            'categories' => CategoryResource::collection(Category::orderBy('cat_name')->get()),
            'taxSettings' => $this->settings->getTaxAndOrderSettings(),
            'paymentConfig' => $this->paymentGatewayManager->driver()->getClientConfig(),
            'paymentAvailability' => $this->settings->getPaymentSettingsPublic(),
            'requireStorePin' => $this->modules->getOptionBool('online_ordering', 'require_table_pin', false),
        ]);
    }

    public function store(StorePublicOrderRequest $request, string $token): RedirectResponse
    {
        $tableToken = $this->tokens->resolveValidToken($token);

        if (! $tableToken) {
            return back()->withErrors([
                'message' => 'This table order link is inactive or expired. Ask staff for a new link.',
            ]);
        }

        $operatorId = User::role('super_admin')->value('id')
            ?? User::role('admin')->value('id')
            ?? User::role('cashier')->value('id')
            ?? User::value('id');

        if (! $operatorId) {
            return back()->withErrors([
                'message' => 'Store operator account is not available. Please order at the cashier counter.',
            ]);
        }

        try {
            $result = $this->orderService->createPublicOrder(
                $request->validated(),
                $tableToken->table_number,
                (int) $operatorId,
            );

            $order = $result['order'];
            $message = $order->payment_method === 'cash'
                ? "Order #{$order->order_code} submitted. Please pay at the cashier counter."
                : 'Please complete your payment to send this order to the kitchen.';

            return back()->with(
                'orderSuccess',
                $this->orderService->formatReceiptPayload($order, $result['paymentCheckout'], $message),
            );
        } catch (ValidationException $e) {
            throw $e;
        } catch (\Throwable $e) {
            Log::error('Public order error: '.$e->getMessage(), [
                'table_number' => $tableToken->table_number,
            ]);

            return back()->withErrors([
                'message' => 'Failed to submit order. Please try again or ask staff for help.',
            ]);
        }
    }
}
