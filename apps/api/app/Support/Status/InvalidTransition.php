<?php

namespace App\Support\Status;

use Illuminate\Http\JsonResponse;
use RuntimeException;

class InvalidTransition extends RuntimeException
{
    public static function between(StatusEnum $from, StatusEnum $to): self
    {
        return new self("No se puede pasar de “{$from->label()}” a “{$to->label()}”.");
    }

    public function render(): JsonResponse
    {
        return response()->json(['message' => $this->getMessage()], 409);
    }
}
