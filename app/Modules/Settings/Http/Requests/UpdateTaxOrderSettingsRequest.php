<?php

namespace App\Modules\Settings\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateTaxOrderSettingsRequest extends FormRequest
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
            'tax_enabled' => ['required', 'boolean'],
            'tax_rate' => ['required', 'numeric', 'min:0', 'max:100'],
            'tax_label' => ['required', 'string', 'max:20'],
            'order_prefix' => ['required', 'string', 'alpha_num', 'min:2', 'max:8'],
            'require_table_number' => ['required', 'boolean'],
            'default_min_stock' => ['required', 'integer', 'min:0', 'max:10000'],
        ];
    }
}
