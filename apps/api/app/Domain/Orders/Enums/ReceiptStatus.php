<?php

namespace App\Domain\Orders\Enums;

enum ReceiptStatus: string
{
    case Partial = 'partial';
    case Complete = 'complete';
}
