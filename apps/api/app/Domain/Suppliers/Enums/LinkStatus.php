<?php

namespace App\Domain\Suppliers\Enums;

enum LinkStatus: string
{
    case Invited = 'invited';
    /** Spec 028: el proveedor pidió conexión y la empresa aún no responde. */
    case Requested = 'requested';
    case Active = 'active';
    case Rejected = 'rejected';
    case Removed = 'removed';
}
