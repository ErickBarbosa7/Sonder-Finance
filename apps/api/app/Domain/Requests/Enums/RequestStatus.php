<?php

namespace App\Domain\Requests\Enums;

use App\Support\Status\StatusEnum;

enum RequestStatus: string implements StatusEnum
{
    case Pending = 'pending';
    case Approved = 'approved';
    case Rejected = 'rejected';
    case Cancelled = 'cancelled';
    case InSourcing = 'in_sourcing';
    case Ordered = 'ordered';
    case Completed = 'completed';

    public function canTransitionTo(StatusEnum $to): bool
    {
        return in_array($to, match ($this) {
            self::Pending => [self::Approved, self::Rejected, self::Cancelled],
            self::Approved => [self::InSourcing, self::Ordered, self::Cancelled],
            self::InSourcing => [self::Ordered, self::Approved],
            self::Ordered => [self::Completed, self::InSourcing, self::Approved], // 071: el proveedor no pudo surtir.
            self::Completed => [self::Ordered], // Reabrir la orden (spec 006 · CA-8).
            default => [],
        }, true);
    }

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Pendiente',
            self::Approved => 'Aprobada',
            self::Rejected => 'Rechazada',
            self::Cancelled => 'Cancelada',
            self::InSourcing => 'En cotización',
            self::Ordered => 'Ordenada',
            self::Completed => 'Completada',
        };
    }
}
