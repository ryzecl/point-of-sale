<?php

namespace App\Modules\OnlineOrdering\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Modules\OnlineOrdering\Services\GuestEmailSettings;
use App\Modules\OnlineOrdering\Services\GuestVerification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class GuestEmailController extends Controller
{
    public function __construct(
        private readonly GuestVerification $verification,
        private readonly GuestEmailSettings $settings,
    ) {}

    public function send(Request $request): RedirectResponse
    {
        $input = $this->validated($request);
        $this->verification->send($request->session(), $input['email'], $input['purpose']);

        return back();
    }

    public function verify(Request $request): RedirectResponse
    {
        $input = $this->validated($request, true);
        $this->verification->verify($request->session(), $input['email'], $input['purpose'], $input['code']);

        return back();
    }

    public function forget(Request $request): RedirectResponse
    {
        $this->verification->forget($request->session());

        return back();
    }

    /** @return array<string, string> */
    private function validated(Request $request, bool $verify = false): array
    {
        abort_unless($this->settings->notificationsEnabled(), 404);
        $data = $request->validate([
            'email' => ['required', 'string', 'max:254', 'email:rfc'],
            'purpose' => ['required', 'in:checkout,history'],
            ...($verify ? ['code' => ['required', 'string', 'regex:/^[0-9]{6}$/D']] : []),
        ]);
        abort_if($data['purpose'] === 'history' && ! $this->settings->historyEnabled(), 404);

        return $data;
    }
}
