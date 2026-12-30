<?php

namespace App\Modules\AccessControl\Http\Requests;

use App\Enums\PermissionName;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RoleStoreRequest extends FormRequest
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
            'role_name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('roles', 'name')->ignore($this->route('role')),
            ],
            'permissions' => 'nullable|array',
            'permissions.*' => [
                'string',
                'exists:permissions,name',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    $superAdminOnly = [
                        PermissionName::SETTING_PAYMENT_MANAGE->value,
                        PermissionName::SETTING_MODULES_MANAGE->value,
                    ];

                    if (in_array($value, $superAdminOnly, true) && ! $this->user()?->hasRole('super_admin')) {
                        $fail('Only Super Admin can assign sensitive system settings permissions.');
                    }
                },
            ],
        ];
    }
}
