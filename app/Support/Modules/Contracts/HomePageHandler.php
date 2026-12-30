<?php

namespace App\Support\Modules\Contracts;

use Illuminate\Http\Request;
use Inertia\Response;

interface HomePageHandler
{
    public function moduleKey(): string;

    public function shouldHandle(Request $request): bool;

    public function render(Request $request): Response;
}
