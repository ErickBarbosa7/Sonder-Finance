<?php

namespace App\Domain\Orders\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int $receipt_id
 * @property int $purchase_order_item_id
 * @property string $quantity
 */
class ReceiptItem extends Model
{
    public $timestamps = false;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['quantity' => 'decimal:2'];
    }
}
