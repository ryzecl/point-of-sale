<?php

namespace App\Support\Modules\Contracts;

use Illuminate\Http\Request;

interface HomePagePropsProvider
{
    public function moduleKey(): string;

    /**
     * @return array<string, mixed>
     */
    public function homePageProps(Request $request): array;
}
