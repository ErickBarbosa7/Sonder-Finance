<?php

namespace App\Domain\Sourcing\Models;

use App\Domain\Sourcing\Enums\QuotationSource;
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
 * @property int|null $captured_by_id
 * @property QuotationSource|null $source
 * @property string|null $attachment_path
 * @property string|null $attachment_name
 * @property Carbon|null $revised_at
 * @property Carbon $created_at
 */
class Quotation extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [ 'source' => QuotationSource::class,
            'status' => QuotationStatus::class,
            'subtotal' => 'decimal:2',
            'tax_rate' => 'decimal:2',
            'tax' => 'decimal:2',
            'total' => 'decimal:2',
            'valid_until' => 'date',
            'revised_at' => 'datetime',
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

    /** Quién envió la cotización desde el portal (023 · CA-2). @return BelongsTo<\App\Models\User, $this> */
    public function submitter(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'submitted_by');
    }

    /** @return HasMany<QuotationItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(QuotationItem::class);
    }

    /** @return \Illuminate\Database\Eloquent\Relations\BelongsTo<\App\Models\User, $this> */
    public function capturedBy(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'captured_by_id');
    }
}
