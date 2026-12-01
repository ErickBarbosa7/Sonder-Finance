<?php

namespace App\Support\Folio;

use Illuminate\Support\Facades\DB;

/** Folios consecutivos por empresa (SOL-00001). Llamar dentro de una transacción. */
class Folio
{
    public static function next(int $companyId, string $prefix): string
    {
        DB::table('company_sequences')->insertOrIgnore(['company_id' => $companyId, 'prefix' => $prefix, 'last_value' => 0]);

        $row = DB::table('company_sequences')
            ->where(['company_id' => $companyId, 'prefix' => $prefix])
            ->lockForUpdate()
            ->first();

        $value = (int) $row->last_value + 1;
        DB::table('company_sequences')
            ->where(['company_id' => $companyId, 'prefix' => $prefix])
            ->update(['last_value' => $value]);

        return sprintf('%s-%05d', $prefix, $value);
    }
}
