<?php

namespace App\Modules\OnlineOrdering\Actions;

use App\Contracts\OrderingGateway;
use App\DTOs\Ordering\PublicOrderRequestData;
use App\Modules\OnlineOrdering\Models\GuestPurchase;
use App\Modules\OnlineOrdering\Services\GuestEmailSettings;
use App\Modules\OnlineOrdering\Services\GuestOrderHistory;
use App\Modules\OnlineOrdering\Services\GuestVerification;
use Illuminate\Contracts\Session\Session;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class SubmitPublicOrder
{
    public function __construct(
        private readonly OrderingGateway $ordering,
        private readonly GuestOrderHistory $history,
        private readonly GuestEmailSettings $settings,
        private readonly GuestVerification $verification,
    ) {}

    /** @param array<string, mixed> $data */
    public function __invoke(Session $session, array $data, int $tableNumber, ?string $tableToken = null): string
    {
        $email = $this->settings->notificationsEnabled() && ! empty($data['customerEmail'])
            ? GuestPurchase::normalize($data['customerEmail']) : null;
        $verified = $email !== null && $this->verification->verifiedEmail($session) === $email;

        if (! $verified && $this->settings->requiresOtp($tableToken !== null)) {
            throw ValidationException::withMessages(['customerEmail' => 'Verify this email before placing your order.']);
        }

        $publicId = (string) Str::uuid();
        $request = new PublicOrderRequestData(
            customerName: (string) $data['customerName'],
            paymentMethod: (string) $data['paymentMethod'],
            cart: array_values(array_map(
                static fn (array $item): array => [
                    'id' => (int) $item['id'],
                    'quantity' => (int) $item['quantity'],
                ],
                $data['cart'],
            )),
            tableNumber: $tableNumber,
            note: isset($data['note']) && $data['note'] !== '' ? (string) $data['note'] : null,
            couponCode: isset($data['couponCode']) && trim((string) $data['couponCode']) !== ''
                ? strtoupper(trim((string) $data['couponCode']))
                : null,
        );

        try {
            $order = $this->ordering->placePublicOrder(
                $request,
                $email === null ? null : static function (int $orderId) use ($email, $verified, $publicId): void {
                    GuestPurchase::create([
                        'order_id' => $orderId,
                        'public_id' => $publicId,
                        'email' => $email,
                        'verified_at' => $verified ? now() : null,
                    ]);
                },
            );
        } catch (ValidationException $exception) {
            throw $exception;
        } catch (Throwable $exception) {
            report($exception);

            throw ValidationException::withMessages([
                'message' => 'Failed to submit order. Please try again or contact staff.',
            ]);
        }

        $this->history->remember($session, $order->id, $publicId, $tableToken);

        return $publicId;
    }
}
