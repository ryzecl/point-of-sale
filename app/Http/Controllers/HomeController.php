<?php

namespace App\Http\Controllers;

use App\Support\Modules\ModuleRegistry;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Fortify\Features;

class HomeController extends Controller
{
    public function __construct(
        private readonly ModuleRegistry $modules,
    ) {}

    public function __invoke(Request $request): Response
    {
        $handler = $this->modules->resolveHomeHandler($request);

        if ($handler !== null) {
            return $handler->render($request);
        }

        return Inertia::render('welcome', [
            'canRegister' => Features::enabled(Features::registration()),
        ]);
    }
}
