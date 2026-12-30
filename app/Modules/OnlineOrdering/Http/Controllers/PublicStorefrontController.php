<?php

namespace App\Modules\OnlineOrdering\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\ItemResource;
use App\Models\Category;
use App\Models\Item;
use App\Models\User;
use App\Modules\OnlineOrdering\Http\Requests\StoreStorefrontOrderRequest;
use App\Services\ItemService;
use App\Services\OrderService;
use App\Services\Payment\PaymentGatewayManager;
use App\Services\SettingService;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PublicStorefrontController extends Controller
{
    public function __construct(
        private readonly ItemService $itemService,
        private readonly OrderService $orderService,
        private readonly SettingService $settings,
        private readonly PaymentGatewayManager $paymentGatewayManager,
        private readonly ModuleRegistry $modules,
    ) {}

    public function index(Request $request): Response
    {
        return $this->renderStorefront($request, '/menu');
    }

    public function renderStorefront(Request $request, string $basePath = '/'): Response
    {
        $filters = $request->only(['search', 'category_id', 'min_price', 'max_price', 'stock_status', 'perPage']);
        $perPage = min(48, max(8, $request->integer('perPage', 12)));

        $query = $this->itemService->applyFilters(
            Item::query()->with('category')->where('is_active', true),
            $filters,
        )->orderBy('name');

        $paymentAvailability = $this->settings->getPaymentSettingsPublic();
        $requireOnlinePayment = $this->modules->getOptionBool('online_ordering', 'require_online_payment', false)
            && $paymentAvailability['non_cash_enabled'];
        $checkoutAllowed = $this->modules->getOptionBool('online_ordering', 'allow_open_storefront_checkout', true);
        $requireStorePin = $this->modules->getOptionBool('online_ordering', 'require_table_pin', false);

        return Inertia::render('modules/online-ordering/PublicStorefront', [
            'basePath' => $basePath,
            'items' => ItemResource::collection($query->paginate($perPage)->withQueryString()),
            'categories' => CategoryResource::collection(Category::orderBy('cat_name')->get()),
            'filters' => $filters,
            'taxSettings' => $this->settings->getTaxAndOrderSettings(),
            'paymentConfig' => $this->paymentGatewayManager->driver()->getClientConfig(),
            'paymentAvailability' => $paymentAvailability,
            'requireOnlinePayment' => $requireOnlinePayment,
            'checkoutAllowed' => $checkoutAllowed,
            'requireStorePin' => $requireStorePin,
        ]);
    }

    public function store(StoreStorefrontOrderRequest $request): RedirectResponse
    {
        if (! $this->modules->getOptionBool('online_ordering', 'allow_open_storefront_checkout', true)) {
            abort(403, 'Storefront checkout is disabled. Please scan a table QR code inside the store.');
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

        $validated = $request->validated();
        $tableNumber = $validated['orderType'] === 'dine_in'
            ? (int) ($validated['tableNumber'] ?? 0)
            : 0;

        try {
            $result = $this->orderService->createPublicOrder(
                $validated,
                $tableNumber,
                (int) $operatorId,
            );

            $order = $result['order'];
            $message = $order->payment_method === 'cash'
                ? "Order #{$order->order_code} submitted. Please pay at the cashier counter."
                : 'Please complete your payment to confirm this order.';

            return back()->with(
                'orderSuccess',
                $this->orderService->formatReceiptPayload($order, $result['paymentCheckout'], $message),
            );
        } catch (ValidationException $e) {
            throw $e;
        } catch (\Throwable $e) {
            Log::error('Storefront order error: '.$e->getMessage(), [
                'order_type' => $validated['orderType'],
            ]);

            return back()->withErrors([
                'message' => 'Failed to submit order. Please try again or contact staff.',
            ]);
        }
    }
}
