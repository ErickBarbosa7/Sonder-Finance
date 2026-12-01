<?php

namespace App\Domain\Suppliers\Enums;

enum LinkStatus: string
{
    case Invited = 'invited';
    case Active = 'active';
    case Rejected = 'rejected';
    case Removed = 'removed';
}
