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

    /** Spec 077 · RN-2: órdenes emitidas que aún no se cierran ("Órdenes en curso"). */
    public static function inProgressValues(): array
    {
        return array_map(fn (self $s) => $s->value, [self::Issued, self::Accepted, self::InProgress, self::Delivered]);
    }

    /** Spec 077 · RN-2: órdenes que cuentan como gasto (emitidas y no rechazadas). */
    public static function spendValues(): array
    {
        return array_map(fn (self $s) => $s->value, array_values(array_filter(self::cases(), fn (self $s) => ! in_array($s, [self::Draft, self::Declined], true))));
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
