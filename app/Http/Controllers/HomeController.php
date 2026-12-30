<?php

namespace App\Http\Controllers;

use App\Support\Modules\ModuleRegistry;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Fortify\Features;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class HomeController extends Controller
{
    public function __construct(
        private readonly ModuleRegistry $modules,
    ) {}

    public function __invoke(Request $request): Response|SymfonyResponse
    {
        $handler = $this->modules->resolveHomeHandler($request);

        if ($handler !== null) {
            return $handler->render($request);
        }

        $moduleProps = $this->modules->resolveHomePageProps($request);
        $inertia = Inertia::render('landing/Index', [
            'canRegister' => Features::enabled(Features::registration()),
            ...$moduleProps,
        ]);

        if (($moduleProps['onlineOrdering']['ordersCount'] ?? 0) > 0) {
            return $inertia->toResponse($request)->header('Cache-Control', 'no-store, private');
        }

        return $inertia;
    }
}
