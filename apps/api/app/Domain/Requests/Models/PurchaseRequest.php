<?php

namespace App\Domain\Requests\Models;

use App\Domain\Companies\Models\Department;
use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Requests\Enums\Priority;
use App\Domain\Requests\Enums\RequestStatus;
use App\Models\User;
use App\Support\Status\HasStatus;
use App\Support\Tenancy\BelongsToCompany;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $company_id
 * @property int|null $department_id
 * @property int $requester_id
 * @property string $folio
 * @property string $title
 * @property string|null $justification
 * @property Priority $priority
 * @property Carbon $needed_by
 * @property RequestStatus $status
 * @property string $total_estimated
 * @property Carbon $created_at
 */
class PurchaseRequest extends Model
{
    use BelongsToCompany, HasStatus;

    protected $guarded = ['id', 'company_id'];

    protected function casts(): array
    {
        return [
            'priority' => Priority::class,
            'status' => RequestStatus::class,
            'needed_by' => 'date',
            'total_estimated' => 'decimal:2',
        ];
    }

    /** @return HasMany<PurchaseRequestItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(PurchaseRequestItem::class)->orderBy('position');
    }

    /** @return HasOne<PurchaseOrder, $this> */
    public function purchaseOrder(): HasOne
    {
        // Spec 071: una orden rechazada por el proveedor ya no cuenta como la orden de la solicitud.
        return $this->hasOne(PurchaseOrder::class)->where('status', '!=', OrderStatus::Declined->value);
    }

    /** @return BelongsTo<User, $this> */
    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_id');
    }

    /** @return BelongsTo<User, $this> */
    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requester_id');
    }

    /** @return BelongsTo<Department, $this> */
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    /**
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        // Solo-solicitante ve únicamente lo suyo (CA-8).
        return $user->hasAnyRole(['admin', 'buyer'])
            ? $query
            : $query->where('requester_id', $user->id);
    }
}
