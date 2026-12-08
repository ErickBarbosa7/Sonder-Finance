<?php

namespace App\Domain\Orders\Enums;

use App\Support\Status\StatusEnum;

enum OrderStatus: string implements StatusEnum
{
    /** Spec 046: guardada sin proveedor ni folio; aún no existe para el proveedor. */
    case Draft = 'draft';
    case Issued = 'issued';
    case Accepted = 'accepted';
    case InProgress = 'in_progress';
    case Delivered = 'delivered';
    case Closed = 'closed';
    /** Spec 071: el proveedor no puede surtirla; no vuelve a moverse. */
    case Declined = 'declined';

    public function canTransitionTo(StatusEnum $to): bool
    {
        return in_array($to, match ($this) {
            self::Draft => [self::Issued],
            self::Issued => [self::Accepted, self::Closed, self::Declined],
            self::Accepted => [self::InProgress, self::Closed],
            self::InProgress => [self::Delivered, self::Closed],
            self::Delivered => [self::Closed, self::InProgress], // Spec 072: corregir recepción con faltantes.
            self::Closed => [self::Issued, self::Accepted, self::InProgress, self::Delivered], // Reabrir (spec 006 · CA-8).
            self::Declined => [],
        }, true);
    }

    /** Pasos que el proveedor puede dar (RN-3). */
    public function nextForSupplier(): ?self
    {
        return match ($this) {
            self::Issued => self::Accepted,
            self::Accepted => self::InProgress,
            self::InProgress => self::Delivered,
            default => null,
        };
    }

    public function isOpen(): bool
    {
        return ! in_array($this, [self::Draft, self::Closed, self::Declined], true);
    }

    /** Spec 059: la empresa registra lo recibido solo después de que el proveedor marca la entrega. */
    public function canReceive(): bool
    {
        return $this === self::Delivered;
    }

    public function label(): string
    {
        return match ($this) {
            self::Draft => 'Borrador',
            self::Issued => 'Emitida',
            self::Accepted => 'Aceptada',
            self::InProgress => 'En proceso',
            self::Delivered => 'Entregada',
            self::Closed => 'Cerrada',
            self::Declined => 'Rechazada por el proveedor',
        };
    }
}
