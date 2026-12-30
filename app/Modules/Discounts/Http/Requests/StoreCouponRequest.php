<?php

namespace App\Modules\Discounts\Http\Requests;

use App\Modules\Discounts\Models\Coupon;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCouponRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $nullableFields = [
            'description',
            'max_discount',
            'min_order_amount',
            'starts_at',
            'ends_at',
            'usage_limit',
        ];

        $merged = [
            'code' => strtoupper(trim((string) $this->input('code', ''))),
        ];

        foreach ($nullableFields as $field) {
            if ($this->has($field) && $this->input($field) === '') {
                $merged[$field] = null;
            }
        }

        $this->merge($merged);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $valueRules = ['required', 'numeric', 'gt:0'];

        if ($this->input('type') === Coupon::TYPE_PERCENT) {
            $valueRules[] = 'lte:100';
        }

        $endsAtRules = ['nullable', 'date'];

        if ($this->filled('starts_at')) {
            $endsAtRules[] = 'after:starts_at';
        }

        return [
            'code' => [
                'required',
                'string',
                'min:3',
                'max:64',
                'regex:/^[A-Z0-9_-]+$/',
                Rule::unique('coupons', 'code')->ignore($this->route('coupon')),
            ],
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
            'type' => ['required', Rule::in([Coupon::TYPE_FIXED, Coupon::TYPE_PERCENT])],
            'value' => $valueRules,
            'max_discount' => ['nullable', 'numeric', 'gt:0'],
            'min_order_amount' => ['nullable', 'numeric', 'min:0'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => $endsAtRules,
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'channel' => ['required', Rule::in([Coupon::CHANNEL_ALL, Coupon::CHANNEL_CASHIER, Coupon::CHANNEL_ONLINE])],
            'is_active' => ['boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'code.regex' => 'Coupon code may only contain letters, numbers, hyphens, and underscores.',
            'code.unique' => 'This coupon code is already in use.',
            'ends_at.after' => 'End date must be after start date.',
            'value.lte' => 'Percentage discount cannot exceed 100%.',
        ];
    }
}
