<?php

namespace App\Http\Requests\Companies;

use App\Support\Tenancy\CurrentCompany;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DepartmentRequest extends FormRequest
{
    use ManagesCompany;

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $companyId = app(CurrentCompany::class)->id();
        $department = $this->route('department');

        return [
            'name' => [
                'required', 'string', 'max:80',
                Rule::unique('departments')->where('company_id', $companyId)->ignore($department),
            ],
            'manager_user_id' => [
                'nullable',
                Rule::exists('company_user', 'user_id')->where('company_id', $companyId),
            ],
        ];
    }
}
