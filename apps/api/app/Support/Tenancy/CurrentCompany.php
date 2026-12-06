<?php

namespace App\Support\Tenancy;

use App\Domain\Companies\Models\Company;

/** Empresa activa de la petición. Registrada como scoped singleton. */
class CurrentCompany
{
    private ?Company $company = null;

    public function set(Company $company): void
    {
        $this->company = $company;
        setPermissionsTeamId($company->id);
    }

    public function clear(): void
    {
        $this->company = null;
        setPermissionsTeamId(null);
    }

    public function get(): ?Company
    {
        return $this->company;
    }

    public function id(): ?int
    {
        return $this->company?->id;
    }

    public function require(): Company
    {
        return $this->company ?? throw new \LogicException('No active company in context.');
    }
}
