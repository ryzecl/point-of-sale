<?php

namespace App\Http\Controllers;

use App\Http\Requests\OfflineOrderStoreRequest;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\ItemResource;
use App\Models\Category;
use App\Models\Item;
use App\Services\ItemService;
use App\Services\OrderService;
use App\Services\Payment\PaymentGatewayManager;
use App\Services\SettingService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class OfflineOrderController extends Controller
{
    public function __construct(
        private readonly OrderService $orderService,
        private readonly SettingService $settingService,
        private readonly PaymentGatewayManager $paymentGatewayManager,
    ) {}

    public function index(Request $request, ItemService $itemService)
    {
        $query = Item::query()->with('category')->where('is_active', true);
        $query = $itemService->applyFilters($query, $request->all());

        $isMobile = Str::contains(
            strtolower((string) $request->userAgent()),
            ['mobile', 'android', 'iphone', 'ipad']
        );

        $defaultPerPage = $isMobile ? 10 : 25;
        $perPage = $request->integer('perPage', $defaultPerPage);

        return Inertia::render('cashier/Index', [
            'items' => ItemResource::collection($query->paginate($perPage)->withQueryString()),
            'categories' => CategoryResource::collection(Category::all()),
            'filters' => $request->only(['search', 'category_id', 'min_price', 'max_price', 'stock_status']),
            'paymentConfig' => $this->paymentGatewayManager->driver()->getClientConfig(),
            'paymentAvailability' => $this->settingService->getPaymentSettingsPublic(),
            'taxSettings' => $this->settingService->getTaxAndOrderSettings(),
        ]);
    }

    public function store(OfflineOrderStoreRequest $request)
    {
        try {
            $validated = $request->validated();
            $result = $this->orderService->createOfflineOrder($validated, (int) Auth::id());

            $order = $result['order'];
            $paymentCheckout = $result['paymentCheckout'];

            $message = $validated['paymentMethod'] === 'cash'
                ? "Order #{$order->order_code} processed successfully!"
                : 'Please complete the payment.';

            return back()->with(
                'orderSuccess',
                $this->orderService->formatReceiptPayload($order, $paymentCheckout, $message)
            );
        } catch (ValidationException $e) {
            throw $e;
        } catch (\Throwable $e) {
            Log::error('Order Error: '.$e->getMessage(), ['trace' => $e->getTraceAsString()]);

            return back()->withErrors([
                'message' => 'Failed to process order. Please try again.',
            ]);
        }
    }
}
