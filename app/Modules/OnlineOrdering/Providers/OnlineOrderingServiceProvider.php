<?php

namespace App\Modules\OnlineOrdering\Providers;

use App\Enums\PermissionName;
use App\Events\OrderPaid;
use App\Events\OrderPlaced;
use App\Events\OrderStatusChanged;
use App\Modules\OnlineOrdering\Handlers\StorefrontHomeHandler;
use App\Modules\OnlineOrdering\Handlers\StorefrontHomePropsProvider;
use App\Modules\OnlineOrdering\Listeners\SendGuestOrderEmailListener;
use App\Support\Modules\MenuItemDefinition;
use App\Support\Modules\MenuRegistry;
use App\Support\Modules\ModuleDefinition;
use App\Support\Modules\ModuleOptionDefinition;
use App\Support\Modules\ModuleRegistry;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class OnlineOrderingServiceProvider extends ServiceProvider
{
    public function boot(ModuleRegistry $modules, MenuRegistry $menu): void
    {
        Event::listen(OrderPlaced::class, [SendGuestOrderEmailListener::class, 'handleOrderPlaced']);
        Event::listen(OrderPaid::class, [SendGuestOrderEmailListener::class, 'handleOrderPaid']);
        Event::listen(OrderStatusChanged::class, [SendGuestOrderEmailListener::class, 'handleOrderStatusChanged']);

        RateLimiter::for('guest-email-send', fn (Request $request) => Limit::perMinute(5)->by($request->ip()));
        RateLimiter::for('guest-email-verify', fn (Request $request) => Limit::perMinute(20)->by($request->ip()));

        $modules->register(new ModuleDefinition(
            key: 'online_ordering',
            name: 'Public Online Ordering (Storefront & QR Table)',
            description: 'Enables the public catalog storefront (/menu or /), search & filters, and shareable table QR links (/order/{token}) that feed pending orders into the Orders queue.',
            category: 'channels',
            defaultEnabled: false,
            locked: false,
            impact: 'When off, /menu, /checkout, /my-orders, /online-ordering/tables, and /order/{token} return 404, and / reverts to the POS landing page.',
            options: [
                new ModuleOptionDefinition(
                    key: 'take_over_homepage',
                    label: 'Use Public Storefront as Homepage (/)',
                    description: 'When off (default), / stays the POS landing page with a Menu link and cart/order history drawer. When on, visitors opening / see the public menu catalog directly.',
                    default: false,
                ),
                new ModuleOptionDefinition(
                    key: 'allow_open_storefront_checkout',
                    label: 'Allow Open Checkout on / and /menu',
                    description: 'When off, / and /menu display a read-only menu catalog; orders can only be placed by scanning a Table QR code.',
                    default: true,
                ),
                new ModuleOptionDefinition(
                    key: 'require_table_pin',
                    label: 'Require Daily 4-Digit Store PIN',
                    description: 'Guests must enter today\'s 4-digit PIN shown at the counter or table board before submitting an order.',
                    default: false,
                ),
                new ModuleOptionDefinition(
                    key: 'require_online_payment',
                    label: 'Require Online Payment on Storefront',
                    description: 'When on, storefront orders at / or /menu must use non-cash payment to prevent unpaid orders from locking stock.',
                    default: false,
                ),
                new ModuleOptionDefinition(
                    key: 'email_enabled',
                    label: 'Enable Guest Email',
                    description: 'Configure SMTP under Email first. Verified buyers receive order confirmations. This switch controls all email options below.',
                ),
                new ModuleOptionDefinition(
                    key: 'require_customer_email',
                    label: 'Require Customer Email',
                    description: 'Ask for an email address on both storefront and table orders. Only verified addresses receive order information.',
                    default: true,
                ),
                new ModuleOptionDefinition(
                    key: 'require_email_otp',
                    label: 'Verify Email Before Storefront Checkout',
                    description: 'Require an email and a six-digit code before reserving stock for storefront orders.',
                    default: true,
                ),
                new ModuleOptionDefinition(
                    key: 'require_table_email_otp',
                    label: 'Verify Email for QR Table Orders',
                    description: 'Require a verified email for QR orders in addition to any store PIN.',
                ),
                new ModuleOptionDefinition(
                    key: 'send_digital_receipt',
                    label: 'Send Digital Receipts',
                    description: 'Email an itemized receipt after a cashier or payment provider confirms payment.',
                    default: true,
                ),
                new ModuleOptionDefinition(
                    key: 'send_order_updates',
                    label: 'Send Order Status Updates',
                    description: 'Notify verified buyers when an order is ready, served, cancelled or expired.',
                ),
                new ModuleOptionDefinition(
                    key: 'email_order_history',
                    label: 'Recover Orders by Email',
                    description: 'Allow guests to verify their email on another device and find orders recorded with that email.',
                    default: true,
                ),
            ],
        ));

        $modules->registerInertiaNamespace('OnlineOrdering', __DIR__.'/../Resources/js/Pages');
        $modules->registerHomeHandler($this->app->make(StorefrontHomeHandler::class));
        $modules->registerHomePropsProvider($this->app->make(StorefrontHomePropsProvider::class));

        $menu->register(new MenuItemDefinition(
            group: 'Channels',
            title: 'Table QR Links',
            href: '/online-ordering/tables',
            icon: 'qr-code',
            permissions: [PermissionName::POS_ACCESS->value],
            module: 'online_ordering',
            order: 10,
        ));

        $this->loadMigrationsFrom(__DIR__.'/../Database/Migrations');
        $this->loadViewsFrom(__DIR__.'/../Resources/views', 'online-ordering');
        $this->loadRoutesFrom(__DIR__.'/../Routes/admin.php');
        $this->loadRoutesFrom(__DIR__.'/../Routes/public.php');
    }
}
