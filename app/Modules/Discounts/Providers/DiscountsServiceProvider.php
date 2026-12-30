<?php

namespace App\Modules\Discounts\Providers;

use App\Contracts\DiscountGateway;
use App\Enums\PermissionName;
use App\Events\OrderPaid;
use App\Modules\Discounts\Listeners\ConfirmCouponRedemptionListener;
use App\Modules\Discounts\Services\CoreDiscountGateway;
use App\Support\Modules\MenuItemDefinition;
use App\Support\Modules\MenuRegistry;
use App\Support\Modules\ModuleDefinition;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;

class DiscountsServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(DiscountGateway::class, CoreDiscountGateway::class);
    }

    public function boot(ModuleRegistry $modules, MenuRegistry $menu): void
    {
        $modules->register(new ModuleDefinition(
            key: 'discounts',
            name: 'Discount Coupons & Vouchers',
            description: 'Supports fixed or percentage coupon codes with optional validity dates, usage quotas, minimum purchase thresholds, and channel scoping.',
            category: 'operations',
            defaultEnabled: true,
            locked: false,
            impact: 'When off, /discounts and coupon preview return 404, the sidebar link is hidden, and checkout hides coupon inputs.',
        ));

        $modules->registerInertiaNamespace('Discounts', __DIR__.'/../Resources/js/Pages');

        $menu->register(new MenuItemDefinition(
            group: 'Operations',
            title: 'Discounts',
            href: '/discounts',
            icon: 'ticket-percent',
            permissions: [PermissionName::DISCOUNT_MANAGE->value],
            module: 'discounts',
            order: 30,
        ));

        Event::listen(OrderPaid::class, ConfirmCouponRedemptionListener::class);

        $this->loadMigrationsFrom(__DIR__.'/../Database/Migrations');
        $this->loadRoutesFrom(__DIR__.'/../Routes/web.php');
    }
}
