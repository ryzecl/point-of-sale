<?php

namespace App\Modules\Order\Http\Controllers;

use App\Contracts\AppSettingsStore;
use App\Contracts\CatalogGateway;
use App\Contracts\PaymentGateway;
use App\DTOs\Catalog\CatalogCategoryData;
use App\Http\Controllers\Controller;
use App\Modules\Order\Http\Requests\OfflineOrderStoreRequest;
use App\Modules\Order\Services\OrderService;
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
        private readonly AppSettingsStore $settings,
        private readonly PaymentGateway $paymentGateway,
        private readonly CatalogGateway $catalog,
    ) {}

    public function index(Request $request)
    {
        $filters = $request->only(['search', 'category_id', 'min_price', 'max_price', 'stock_status', 'perPage']);

        $isMobile = Str::contains(
            strtolower((string) $request->userAgent()),
            ['mobile', 'android', 'iphone', 'ipad']
        );

        $defaultPerPage = $isMobile ? 10 : 25;
        $perPage = $request->integer('perPage', $defaultPerPage);

        return Inertia::render('Order::cashier/Index', [
            'items' => $this->catalog->paginateActiveItems($filters, $perPage)->toArray(),
            'categories' => [
                'data' => array_map(
                    static fn (CatalogCategoryData $category): array => $category->toArray(),
                    $this->catalog->listCategories(),
                ),
            ],
            'filters' => $request->only(['search', 'category_id', 'min_price', 'max_price', 'stock_status']),
            'paymentConfig' => $this->paymentGateway->getClientConfig(),
            'paymentAvailability' => $this->settings->getPaymentSettingsPublic(),
            'taxSettings' => $this->settings->getTaxAndOrderSettings(),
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
