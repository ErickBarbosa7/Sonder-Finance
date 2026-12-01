<?php

namespace App\Domain\Orders\Models;

use App\Domain\Orders\Enums\ReceiptStatus;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $purchase_order_id
 * @property ReceiptStatus $status
 * @property string|null $notes
 * @property Carbon $created_at
 */
class Receipt extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['status' => ReceiptStatus::class];
    }

    /** @return BelongsTo<User, $this> */
    public function receiver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'received_by');
    }

    /** @return HasMany<ReceiptItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(ReceiptItem::class);
    }
}
