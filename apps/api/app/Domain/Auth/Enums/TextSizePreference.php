<?php

namespace App\Domain\Auth\Enums;

/** Spec 051 · RN-2: tamaño de texto elegido por el usuario. */
enum TextSizePreference: string
{
    case Normal = 'normal';
    case Large = 'large';
    case XLarge = 'xlarge';
}
