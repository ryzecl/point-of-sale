<?php

namespace App\Modules\OnlineOrdering\Http\Controllers\Storefront;

use App\Contracts\OrderingGateway;
use App\Http\Controllers\Controller;
use App\Modules\OnlineOrdering\Http\Resources\GuestOrderResource;
use App\Modules\OnlineOrdering\Services\GuestOrderHistory;
use App\Modules\OnlineOrdering\Services\GuestVerification;
use App\Modules\OnlineOrdering\Services\TableTokenService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GuestOrderController extends Controller
{
    public function __construct(
        private readonly GuestOrderHistory $history,
        private readonly OrderingGateway $ordering,
        private readonly TableTokenService $tableTokens,
    ) {}

    public function index(Request $request, GuestVerification $verification): Response
    {
        return Inertia::render('OnlineOrdering::public/orders/Index', [
            'emailVerification' => $verification->props($request->session(), 'history'),
            'orders' => array_map(
                static fn (array $entry): array => (new GuestOrderResource($entry['order'], $entry['id']))->resolve($request),
                $this->history->all($request->session()),
            ),
        ]);
    }

    public function show(Request $request, string $id): Response
    {
        return $this->renderOrder($request, $id, success: false);
    }

    public function success(Request $request, string $id): Response
    {
        return $this->renderOrder($request, $id, success: true);
    }

    private function renderOrder(Request $request, string $id, bool $success): Response
    {
        ['order' => $order, 'tableToken' => $tableToken] = $this->history->find($request->session(), $id);
        $payment = $order->pendingPayment;
        $paymentConfig = $payment !== null && $payment->flow === 'snap_popup'
            ? $this->ordering->getPublicPaymentClientConfig($payment->provider)
            : null;
        $validTable = $tableToken !== null ? $this->tableTokens->resolveValidToken($tableToken) : null;

        return Inertia::render('OnlineOrdering::public/orders/Show', [
            'order' => (new GuestOrderResource($order, $id))->resolve($request),
            'success' => $success,
            'paymentCheckout' => $payment?->toArray(),
            'paymentConfig' => $paymentConfig,
            'menuUrl' => $validTable !== null
                ? route('online-ordering.public.show', ['token' => $validTable->token], absolute: false)
                : route('online-ordering.storefront.index', absolute: false),
        ]);
    }
}
