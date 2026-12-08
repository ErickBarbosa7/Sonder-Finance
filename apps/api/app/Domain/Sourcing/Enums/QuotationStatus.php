<?php

namespace App\Domain\Sourcing\Enums;

enum QuotationStatus: string
{
    case Submitted = 'submitted';
    case Selected = 'selected';
    case Discarded = 'discarded';
    /** Spec 071: se eligió, pero el proveedor no pudo surtir la orden. Ya no se puede elegir. */
    case Withdrawn = 'withdrawn';
}
