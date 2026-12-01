<?php

namespace App\Domain\Sourcing\Models;

use App\Domain\Sourcing\Enums\QuotationStatus;
use App\Domain\Suppliers\Models\Supplier;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $rfq_id
 * @property int $supplier_id
 * @property QuotationStatus $status
 * @property string $subtotal
 * @property string $tax_rate
 * @property string $tax
 * @property string $total
 * @property int $delivery_days
 * @property string $payment_terms
 * @property Carbon $valid_until
 * @property string|null $notes
 * @property Carbon $created_at
 */
class Quotation extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'status' => QuotationStatus::class,
            'subtotal' => 'decimal:2',
            'tax_rate' => 'decimal:2',
            'tax' => 'decimal:2',
            'total' => 'decimal:2',
            'valid_until' => 'date',
        ];
    }

    /** @return BelongsTo<Rfq, $this> */
    public function rfq(): BelongsTo
    {
        return $this->belongsTo(Rfq::class);
    }

    /** @return BelongsTo<Supplier, $this> */
    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class);
    }

    /** @return HasMany<QuotationItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(QuotationItem::class);
    }
}
