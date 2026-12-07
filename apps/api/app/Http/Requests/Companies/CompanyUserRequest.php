<?php

namespace App\Http\Requests\Companies;

use App\Domain\Companies\Enums\CompanyRole;
use App\Rules\MexicanPhone;
use App\Rules\PersonName;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CompanyUserRequest extends FormRequest
{
    use ManagesCompany;

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $creating = $this->isMethod('POST');

        return [
            'name' => [$creating ? 'required' : 'sometimes', 'string', 'max:120', new PersonName],
            'email' => [$creating ? 'required' : 'prohibited', 'email', 'max:160'],
            'phone' => ['nullable', 'string', new MexicanPhone],
            'department_id' => [
                'nullable',
                Rule::exists('departments', 'id')->where('company_id', app(CurrentCompany::class)->id()),
            ],
            'roles' => [$creating ? 'required' : 'sometimes', 'array', 'min:1'],
            'roles.*' => [Rule::in(CompanyRole::values())],
            'is_active' => ['sometimes', 'boolean'],
            'deliver_password' => ['sometimes', 'boolean'], // spec 051 · CA-11
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return ['roles.*.not_in' => 'El rol de propietario no se puede asignar desde aquí.'];
    }
}
