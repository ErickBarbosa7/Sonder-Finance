<?php

namespace App\Domain\Suppliers\Models;

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Enums\LinkStatus;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\Pivot;
use Illuminate\Support\Carbon;

/**
 * Vínculo comercial empresa–proveedor.
 *
 * @property int $id
 * @property int $company_id
 * @property int $supplier_id
 * @property LinkStatus $status
 * @property string $initiated_by company|supplier
 * @property string|null $request_message
 * @property Carbon|null $invited_at
 * @property Carbon|null $responded_at
 * @property Carbon|null $removed_at
 * @property int|null $removed_by
 */
class CompanySupplier extends Pivot
{
    protected $table = 'company_supplier';

    public $incrementing = true;

    protected function casts(): array
    {
        return ['status' => LinkStatus::class, 'invited_at' => 'datetime', 'responded_at' => 'datetime', 'removed_at' => 'datetime'];
    }

    /** @return BelongsTo<Company, $this> */
    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    /** @return BelongsTo<Supplier, $this> */
    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class);
    }
}
