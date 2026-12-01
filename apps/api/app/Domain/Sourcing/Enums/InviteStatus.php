<?php

namespace App\Domain\Sourcing\Enums;

enum InviteStatus: string
{
    case Invited = 'invited';
    case Viewed = 'viewed';
    case Quoted = 'quoted';
    case Declined = 'declined';
}
