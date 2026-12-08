<?php

namespace App\Domain\Orders\Enums;

/** Spec 071 · RN-2: por qué el proveedor no puede surtir una orden emitida. */
enum OrderDeclineReason: string
{
    case OutOfStock = 'out_of_stock';
    case PriceChanged = 'price_changed';
    case CannotMeetDate = 'cannot_meet_date';
    case Other = 'other';

    public function label(): string
    {
        return match ($this) {
            self::OutOfStock => 'Sin existencia',
            self::PriceChanged => 'Cambió el precio',
            self::CannotMeetDate => 'No llego a la fecha de entrega',
            self::Other => 'Otro',
        };
    }
}
