<?php

namespace App\Domain\Orders\Models;

use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Requests\Models\PurchaseRequest;
use App\Domain\Sourcing\Models\Quotation;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Status\HasStatus;
use App\Support\Tenancy\BelongsToCompany;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Orden de compra (OC).
 *
 * @property int $id
 * @property int $company_id
 * @property int $purchase_request_id
 * @property int|null $supplier_id
 * @property int|null $quotation_id
 * @property string|null $folio
 * @property OrderStatus $status
 * @property string $subtotal
 * @property string $tax_rate
 * @property string $tax
 * @property string $total
 * @property int|null $delivery_days
 * @property string $payment_terms
 * @property string|null $notes
 * @property string|null $decline_reason
 * @property string|null $decline_note
 * @property int|null $replaces_order_id
 * @property Carbon $created_at
 */
class PurchaseOrder extends Model
{
    use BelongsToCompany, HasStatus;

    protected $guarded = ['id', 'company_id'];

    protected function casts(): array
    {
        return [
            'status' => OrderStatus::class,
            'subtotal' => 'decimal:2',
            'tax_rate' => 'decimal:2',
            'tax' => 'decimal:2',
            'total' => 'decimal:2',
        ];
    }

    /**
     * Lo que ve el proveedor: nunca borradores (spec 046 · CA-10).
     *
     * @param  Builder<PurchaseOrder>  $query
     * @return Builder<PurchaseOrder>
     */
    public function scopeIssued(Builder $query): Builder
    {
        return $query->where('status', '!=', OrderStatus::Draft->value);
    }

    /** @return BelongsTo<PurchaseRequest, $this> */
    public function purchaseRequest(): BelongsTo
    {
        return $this->belongsTo(PurchaseRequest::class);
    }

    /** @return BelongsTo<Supplier, $this> */
    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class);
    }

    /** @return BelongsTo<Quotation, $this> */
    public function quotation(): BelongsTo
    {
        return $this->belongsTo(Quotation::class);
    }

    /** Spec 071: orden que el proveedor no pudo surtir y que esta reemplaza. @return BelongsTo<PurchaseOrder, $this> */
    public function replacedOrder(): BelongsTo
    {
        return $this->belongsTo(PurchaseOrder::class, 'replaces_order_id');
    }

    /** @return BelongsTo<User, $this> */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** @return HasMany<PurchaseOrderItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(PurchaseOrderItem::class);
    }

    /** @return HasMany<Receipt, $this> */
    public function receipts(): HasMany
    {
        return $this->hasMany(Receipt::class);
    }
}
