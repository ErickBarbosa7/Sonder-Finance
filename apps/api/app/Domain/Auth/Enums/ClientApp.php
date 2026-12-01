<?php

namespace App\Domain\Auth\Enums;

/** App desde la que se inicia sesión. Define qué tipo de usuario puede entrar. */
enum ClientApp: string
{
    case Business = 'business';
    case Suppliers = 'suppliers';
    case Mobile = 'mobile';
    /** Spec 018: login único de la landing; entra cualquier cuenta y la landing la manda a su app. */
    case Web = 'web';

    public function allows(UserType $type): bool
    {
        return match ($this) {
            self::Suppliers => $type === UserType::Supplier,
            self::Business, self::Mobile => $type === UserType::Company,
            self::Web => true,
        };
    }

    public function rejectionMessage(): string
    {
        return match ($this) {
            self::Suppliers => 'Esta cuenta es de empresa. Entra en Sonder Business.',
            self::Business, self::Mobile => 'Esta cuenta es de proveedor. Entra en Sonder Suppliers.',
            self::Web => '',
        };
    }
}
