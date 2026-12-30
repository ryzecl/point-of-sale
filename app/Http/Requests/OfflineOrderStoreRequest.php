<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class OfflineOrderStoreRequest extends FormRequest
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
            'customerName' => 'required|string|max:100',
            'paymentMethod' => 'required|in:cash,transfer',
            'paymentAmount' => $this->paymentMethod === 'cash'
                ? 'required|numeric|min:0'
                : 'nullable|numeric|min:0',
            'tableNumber' => 'required|integer|min:1',
            'note' => 'nullable|string|max:255',
            'cart' => 'required|array|min:1',
            'cart.*.id' => [
                'required',
                Rule::exists('items', 'id')->where('is_active', true)->whereNull('deleted_at'),
            ],
            'cart.*.quantity' => 'required|integer|min:1',
        ];
    }

    public function messages(): array
    {
        return [
            'cart.required' => 'Cart cannot be empty.',
            'cart.*.id.exists' => 'One or more selected items are unavailable.',
            'paymentAmount.min' => 'Payment amount must be valid.',
            'tableNumber.required' => 'Table number is required.',
        ];
    }
}
