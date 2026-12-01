<?php

namespace App\Domain\Sourcing\Enums;

enum QuotationStatus: string
{
    case Submitted = 'submitted';
    case Selected = 'selected';
    case Discarded = 'discarded';
}
