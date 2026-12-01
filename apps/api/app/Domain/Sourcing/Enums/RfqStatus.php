<?php

namespace App\Domain\Sourcing\Enums;

use App\Support\Status\StatusEnum;

enum RfqStatus: string implements StatusEnum
{
    case Open = 'open';
    case Awarded = 'awarded';
    case Cancelled = 'cancelled';

    public function canTransitionTo(StatusEnum $to): bool
    {
        return $this === self::Open && in_array($to, [self::Awarded, self::Cancelled], true);
    }

    public function label(): string
    {
        return match ($this) {
            self::Open => 'Abierta',
            self::Awarded => 'Adjudicada',
            self::Cancelled => 'Cancelada',
        };
    }
}
