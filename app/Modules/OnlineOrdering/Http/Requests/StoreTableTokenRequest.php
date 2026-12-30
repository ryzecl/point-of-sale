<?php

namespace App\Modules\OnlineOrdering\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreTableTokenRequest extends FormRequest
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
            'table_number' => ['required', 'integer', 'min:1', 'max:999'],
            'is_permanent' => ['nullable', 'boolean'],
            'valid_hours' => ['nullable', 'integer', 'min:1', 'max:8760', 'required_if:is_permanent,false'],
        ];
    }
}
