<?php

namespace App\Support\Status;

/** Contrato de los enums de estado con máquina de transiciones. */
interface StatusEnum extends \BackedEnum
{
    public function canTransitionTo(self $to): bool;

    public function label(): string;
}
