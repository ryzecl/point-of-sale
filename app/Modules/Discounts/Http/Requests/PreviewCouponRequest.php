<?php

namespace App\Modules\Discounts\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PreviewCouponRequest extends FormRequest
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
        return [
            'code' => ['required', 'string', 'max:64'],
            'channel' => ['required', Rule::in(['cashier', 'online_ordering'])],
            'cart' => ['required', 'array', 'min:1', 'max:100'],
            'cart.*.id' => ['required', 'integer', 'min:1'],
            'cart.*.quantity' => ['required', 'integer', 'min:1', 'max:999'],
        ];
    }
}
