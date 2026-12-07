<?php

namespace App\Domain\Orders\Enums;

enum ReceiptStatus: string
{
    case Partial = 'partial';
    case Complete = 'complete';
    /** Spec 058: devuelve cantidades a pendiente al reabrir o corregir una orden. */
    case Adjustment = 'adjustment';
}
