<?php

namespace App\Domain\Companies\Enums;

enum CompanyRole: string
{
    case Admin = 'admin';
    case Buyer = 'buyer';
    case Requester = 'requester';

    public function label(): string
    {
        return match ($this) {
            self::Admin => 'Administrador',
            self::Buyer => 'Comprador',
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
        return [self::Admin->value];
    }
}
