<?php

namespace App\Modules\OnlineOrdering\Tests;

use App\Enums\OrderStatus;
use App\Modules\OnlineOrdering\Models\TableToken;
use App\Modules\OnlineOrdering\Services\StorePinService;
use App\Support\Modules\ModuleRegistry;

class TableOrderingTest extends OnlineOrderingTestCase
{
    public function test_online_ordering_module_toggle_and_public_order_flow(): void
    {
        // Off by default: routes return 404.
        $this->actingAs($this->cashier)
            ->get('/online-ordering/tables')
            ->assertNotFound();

        $this->get('/order/nonexistent-token')
            ->assertNotFound();

        $this->get('/checkout')->assertNotFound();
        $this->get('/my-orders')->assertNotFound();

        app(ModuleRegistry::class)->setEnabled('online_ordering', true);

        $this->actingAs($this->cashier)
            ->post('/online-ordering/tables', [
                'table_number' => 7,
                'valid_hours' => 24,
            ])
            ->assertRedirect();

        $token = TableToken::where('table_number', 7)->firstOrFail();

        $this->get("/order/{$token->token}")
            ->assertOk();

        $this->post("/order/{$token->token}", [
            'customerName' => 'Table Guest',
            'paymentMethod' => 'cash',
            'note' => 'Less ice',
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 2],
            ],
        ])
            ->assertRedirectContains('/my-orders/');

        $this->assertDatabaseHas('orders', [
            'customer_name' => 'Table Guest',
            'table_number' => 7,
            'status' => OrderStatus::PENDING->value,
        ]);

        $this->assertEquals(8, $this->item->fresh()->stock);
    }

    public function test_permanent_table_token_and_regenerate_flow(): void
    {
        app(ModuleRegistry::class)->setEnabled('online_ordering', true);

        $this->actingAs($this->cashier)
            ->post('/online-ordering/tables', [
                'table_number' => 12,
                'is_permanent' => true,
            ])
            ->assertRedirect();

        $token = TableToken::where('table_number', 12)->firstOrFail();
        $this->assertNull($token->expires_at);
        $this->assertTrue($token->isValid());

        $oldTokenValue = $token->token;

        $this->get("/order/{$oldTokenValue}")
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('tokenValid', true));

        $this->actingAs($this->cashier)
            ->patch("/online-ordering/tables/{$token->id}/regenerate")
            ->assertRedirect();

        $token->refresh();
        $this->assertNotEquals($oldTokenValue, $token->token);

        $this->get("/order/{$oldTokenValue}")
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('tokenValid', false));

        $this->get("/order/{$token->token}")
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('tokenValid', true));
    }

    public function test_daily_store_pin_blocks_wrong_pin_and_supports_rotation(): void
    {
        app(ModuleRegistry::class)->setMany(
            ['online_ordering' => true],
            ['online_ordering' => ['require_table_pin' => true]],
        );

        $pinService = app(StorePinService::class);
        $validPin = $pinService->getTodayPin();

        $this->post('/menu/order', [
            'customerName' => 'No Pin Guest',
            'orderType' => 'takeaway',
            'paymentMethod' => 'cash',
            'storePin' => $validPin === '9999' ? '0000' : '9999',
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 1],
            ],
        ])->assertSessionHasErrors('storePin');

        $this->post('/menu/order', [
            'customerName' => 'Valid Pin Guest',
            'orderType' => 'takeaway',
            'paymentMethod' => 'cash',
            'storePin' => $validPin,
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 1],
            ],
        ])
            ->assertRedirectContains('/my-orders/');

        $this->actingAs($this->cashier)
            ->post('/online-ordering/pin/rotate')
            ->assertRedirect();

        $newPin = $pinService->getTodayPin();
        $this->assertTrue($pinService->verify($newPin));
    }
}
