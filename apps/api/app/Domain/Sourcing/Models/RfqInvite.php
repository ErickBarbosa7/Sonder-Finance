<?php

namespace App\Domain\Sourcing\Models;

use App\Domain\Sourcing\Enums\InviteStatus;
use Illuminate\Database\Eloquent\Relations\Pivot;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $rfq_id
 * @property int $supplier_id
 * @property InviteStatus $status
 * @property Carbon|null $viewed_at
 * @property Carbon|null $responded_at
 */
class RfqInvite extends Pivot
{
    protected $table = 'rfq_supplier';

    public $incrementing = true;

    protected function casts(): array
    {
        return ['status' => InviteStatus::class, 'viewed_at' => 'datetime', 'responded_at' => 'datetime'];
    }
}
