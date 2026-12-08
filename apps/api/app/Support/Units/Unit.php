<?php

namespace App\Support\Units;

/**
 * Spec 076 · Unidades de compra. Las que se cuentan solo aceptan cantidades enteras;
 * las que se miden aceptan hasta 2 decimales. El valor es el texto que se guarda.
 */
enum Unit: string
{
    case Piece = 'pieza';
    case Box = 'caja';
    case Pack = 'paquete';
    case Set = 'juego';
    case Pair = 'par';
    case Sack = 'saco';
    case Roll = 'rollo';
    case Bucket = 'cubeta';
    case Kit = 'kit';
    case Service = 'servicio';
    case Kilogram = 'kg';
    case Ton = 'tonelada';
    case Liter = 'litro';
    case Meter = 'metro';
    case CubicMeter = 'm3';

    public function allowsDecimals(): bool
    {
        return in_array($this, [self::Kilogram, self::Ton, self::Liter, self::Meter, self::CubicMeter], true);
    }

    /**
     * Mensaje de error si la cantidad no cabe en la unidad; null si es válida.
     * Unidades fuera de la lista (datos anteriores) aceptan decimales.
     */
    public static function quantityError(string $unit, float|int|string $quantity, string $description): ?string
    {
        $case = self::tryFrom(mb_strtolower(trim($unit)));
        if ($case === null || $case->allowsDecimals()) {
            return null;
        }

        return fmod((float) $quantity, 1.0) !== 0.0
            ? "{$description} se cuenta por {$case->value}: escribe un número entero."
            : null;
    }
}
