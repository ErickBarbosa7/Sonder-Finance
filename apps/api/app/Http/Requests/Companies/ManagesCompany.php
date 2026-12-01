<?php

namespace App\Http\Requests\Companies;

use App\Domain\Companies\Enums\CompanyRole;

/** Solo owner y admin gestionan la empresa (RN-3). */
trait ManagesCompany
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->hasAnyRole(CompanyRole::managers());
    }
}
