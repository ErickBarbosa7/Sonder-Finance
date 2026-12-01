<?php

namespace App\Domain\Sourcing\Models;

use App\Domain\Requests\Models\PurchaseRequest;
use App\Domain\Sourcing\Enums\RfqStatus;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Status\HasStatus;
use App\Support\Tenancy\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Solicitud de cotización (RFQ).
 *
 * @property int $id
 * @property int $company_id
 * @property int $purchase_request_id
 * @property string $folio
 * @property Carbon $due_at
 * @property string|null $notes
 * @property RfqStatus $status
 * @property int|null $awarded_quotation_id
 * @property Carbon $created_at
 */
class Rfq extends Model
{
    use BelongsToCompany, HasStatus;

    protected $guarded = ['id', 'company_id'];

    protected function casts(): array
    {
        return ['status' => RfqStatus::class, 'due_at' => 'datetime'];
    }

    public function isAcceptingQuotes(): bool
    {
        return $this->status === RfqStatus::Open && $this->due_at->isFuture();
    }

    /** @return BelongsTo<PurchaseRequest, $this> */
    public function purchaseRequest(): BelongsTo
    {
        return $this->belongsTo(PurchaseRequest::class);
    }

    /** @return BelongsTo<User, $this> */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** @return BelongsToMany<Supplier, $this, RfqInvite, 'invite'> */
    public function suppliers(): BelongsToMany
    {
        return $this->belongsToMany(Supplier::class)
            ->using(RfqInvite::class)
            ->as('invite')
            ->withPivot(['id', 'status', 'viewed_at', 'responded_at'])
            ->withTimestamps();
    }

    /** @return HasMany<Quotation, $this> */
    public function quotations(): HasMany
    {
        return $this->hasMany(Quotation::class);
    }
}
