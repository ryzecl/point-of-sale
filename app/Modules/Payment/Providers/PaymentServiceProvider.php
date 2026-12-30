<?php

namespace App\Modules\Payment\Providers;

use App\Contracts\PaymentGateway;
use App\Modules\Payment\Services\PaymentGatewayManager;
use Illuminate\Support\ServiceProvider;

class PaymentServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(PaymentGatewayManager::class);
        $this->app->alias(PaymentGatewayManager::class, PaymentGateway::class);
    }

    public function boot(): void
    {
        $this->loadRoutesFrom(__DIR__.'/../Routes/api.php');
    }
}
