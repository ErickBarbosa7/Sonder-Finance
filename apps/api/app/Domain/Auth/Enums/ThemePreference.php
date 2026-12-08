<?php

namespace App\Domain\Auth\Enums;

/** Spec 051 · RN-2: tema de la interfaz elegido por el usuario. */
enum ThemePreference: string
{
    case Light = 'light';
    case Dark = 'dark';
    case System = 'system';
    /** Spec 065: tema claro de tonos cálidos para descansar la vista. */
    case Warm = 'warm';
}
