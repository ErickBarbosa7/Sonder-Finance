<?php

namespace App\Domain\Sourcing\Enums;

/** Spec 012 · CA-2: de dónde salió una cotización capturada por compras. */
enum QuotationSource: string
{
    case Phone = 'phone';
    case Email = 'email';
    case Whatsapp = 'whatsapp';
    case InPerson = 'in_person';
    case Other = 'other';

    public function label(): string
    {
        return match ($this) {
            self::Phone => 'Teléfono',
            self::Email => 'Correo',
            self::Whatsapp => 'WhatsApp',
            self::InPerson => 'En persona',
            self::Other => 'Otro',
        };
    }
}
