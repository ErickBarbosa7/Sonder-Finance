<?php

namespace App\Domain\Companies\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\Pivot;

/**
 * @property int $id
 * @property int $company_id
 * @property int $user_id
 * @property int|null $department_id
 * @property bool $is_active
 */
class Membership extends Pivot
{
    protected $table = 'company_user';

    public $incrementing = true;

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    /** @return BelongsTo<Department, $this> */
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }
}
