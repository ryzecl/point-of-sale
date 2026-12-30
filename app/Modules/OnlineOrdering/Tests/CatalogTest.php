<?php

namespace App\Modules\OnlineOrdering\Tests;

use App\Modules\OnlineOrdering\Services\GuestOrderHistory;
use App\Support\Modules\ModuleRegistry;

class CatalogTest extends OnlineOrderingTestCase
{
    public function test_homepage_switches_dynamically_with_online_ordering_and_option(): void
    {
        // Default: online_ordering is OFF -> / renders the landing page without onlineOrdering props.
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('landing/Index')
                ->missing('onlineOrdering')
            );

        $this->get('/menu')->assertNotFound();

        // Enable module with default options -> / stays on the landing page with Menu & drawer props.
        app(ModuleRegistry::class)->setEnabled('online_ordering', true);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('landing/Index')
                ->where('onlineOrdering.menuUrl', '/menu')
                ->where('onlineOrdering.ordersUrl', '/my-orders')
                ->where('onlineOrdering.checkoutAllowed', true)
                ->where('onlineOrdering.ordersCount', 0)
            );

        $this->get('/menu?search='.$this->item->name.'&stock_status=available')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('OnlineOrdering::public/catalog/Index')
                ->where('basePath', '/menu')
                ->has('items.data', 1)
            );

        // Turn take_over_homepage ON -> / renders the public catalog directly.
        app(ModuleRegistry::class)->setOption('online_ordering', 'take_over_homepage', true);

        $this->get('/?search='.$this->item->name.'&stock_status=available')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('OnlineOrdering::public/catalog/Index')
                ->where('basePath', '/')
                ->has('items.data', 1)
            );

        // Turn take_over_homepage OFF -> / returns to the landing page while /menu serves storefront.
        app(ModuleRegistry::class)->setOption('online_ordering', 'take_over_homepage', false);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('landing/Index'));

        $this->get('/menu')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('OnlineOrdering::public/catalog/Index')
                ->where('basePath', '/menu')
            );
    }

    public function test_open_storefront_checkout_can_be_disabled_to_read_only(): void
    {
        app(ModuleRegistry::class)->setMany(
            ['online_ordering' => true],
            ['online_ordering' => ['allow_open_storefront_checkout' => false]],
        );

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('landing/Index')
                ->where('onlineOrdering.checkoutAllowed', false)
            );

        $this->get('/menu')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('OnlineOrdering::public/catalog/Index')
                ->where('checkoutAllowed', false)
            );

        $this->post('/menu/order', [
            'customerName' => 'Direct Web Guest',
            'orderType' => 'takeaway',
            'paymentMethod' => 'cash',
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 1],
            ],
        ])->assertForbidden();
    }

    public function test_landing_page_shares_session_scoped_recent_orders_when_online_ordering_is_enabled(): void
    {
        app(ModuleRegistry::class)->setEnabled('online_ordering', true);

        $this->post('/menu/order', [
            'customerName' => 'Landing Drawer Guest',
            'orderType' => 'takeaway',
            'paymentMethod' => 'cash',
            'cart' => [
                ['id' => $this->item->id, 'quantity' => 1],
            ],
        ])->assertRedirectContains('/my-orders/');

        $publicId = array_key_first(session()->get(GuestOrderHistory::SESSION_KEY));

        $this->get('/')
            ->assertOk()
            ->assertHeader('Cache-Control', 'no-store, private')
            ->assertInertia(fn ($page) => $page
                ->component('landing/Index')
                ->where('onlineOrdering.ordersCount', 1)
                ->where('onlineOrdering.activeOrdersCount', 1)
                ->where('onlineOrdering.recentOrders.0.id', $publicId)
                ->missing('onlineOrdering.recentOrders.0.customerName')
            );

        $this->flushSession();

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('landing/Index')
                ->where('onlineOrdering.ordersCount', 0)
                ->where('onlineOrdering.activeOrdersCount', 0)
                ->has('onlineOrdering.recentOrders', 0)
            );
    }
}
