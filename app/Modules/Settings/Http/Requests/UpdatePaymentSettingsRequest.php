<?php

namespace App\Modules\Settings\Http\Requests;

use App\Contracts\PaymentGateway;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdatePaymentSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $drivers = array_column(app(PaymentGateway::class)->availableDrivers(), 'key');

        return [
            'cash_enabled' => ['required', 'boolean'],
            'non_cash_enabled' => ['required', 'boolean'],
            'active_provider' => ['required', 'string', Rule::in($drivers)],
            'midtrans_is_production' => ['required', 'boolean'],
            'midtrans_client_key' => ['nullable', 'string', 'max:255'],
            'midtrans_server_key' => ['nullable', 'string', 'max:255'],
            'midtrans_signature_key' => ['nullable', 'string', 'max:255'],
            'midtrans_snap_url' => ['nullable', 'url', 'max:255'],
            'clear_midtrans_server_key' => ['nullable', 'boolean'],
            'clear_midtrans_signature_key' => ['nullable', 'boolean'],
            'manual_qris_label' => ['nullable', 'string', 'max:60'],
            'manual_qris_instructions' => ['nullable', 'string', 'max:300'],
            'manual_qris_image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'remove_manual_qris_image' => ['nullable', 'boolean'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if (! $this->boolean('cash_enabled') && ! $this->boolean('non_cash_enabled')) {
                    $validator->errors()->add(
                        'cash_enabled',
                        'At least one payment method (Cash or Non-Cash) must stay enabled.',
                    );
                }
            },
        ];
    }
}
