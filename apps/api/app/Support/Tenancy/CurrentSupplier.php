<?php

namespace App\Support\Tenancy;

use App\Domain\Suppliers\Models\Supplier;

/** Proveedor del usuario autenticado en el portal. */
class CurrentSupplier
{
    private ?Supplier $supplier = null;

    public function set(Supplier $supplier): void
    {
        $this->supplier = $supplier;
    }

    public function require(): Supplier
    {
        return $this->supplier ?? throw new \LogicException('No supplier in context.');
    }
}
