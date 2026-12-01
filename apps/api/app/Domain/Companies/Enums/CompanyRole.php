<?php

namespace App\Domain\Companies\Enums;

enum CompanyRole: string
{
    case Owner = 'owner';
    case Admin = 'admin';
    case Buyer = 'buyer';
    case Approver = 'approver';
    case Requester = 'requester';

    public function label(): string
    {
        return match ($this) {
            self::Owner => 'Propietario',
            self::Admin => 'Administrador',
            self::Buyer => 'Comprador',
            self::Approver => 'Aprobador',
            self::Requester => 'Solicitante',
        };
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }

    /** @return list<string> */
    public static function managers(): array
    {
        return [self::Owner->value, self::Admin->value];
    }
}
