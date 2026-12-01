<?php

namespace App\Domain\Auth\Enums;

enum UserType: string
{
    case Company = 'company';
    case Supplier = 'supplier';
}
