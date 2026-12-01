<?php

namespace App\Domain\Sourcing\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int $purchase_request_item_id
 * @property string $quantity
 * @property string $unit_price
 * @property string|null $notes
 */
class QuotationItem extends Model
{
    public $timestamps = false;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['quantity' => 'decimal:2', 'unit_price' => 'decimal:2'];
    }
}
