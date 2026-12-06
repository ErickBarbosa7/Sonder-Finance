<?php

namespace App\Domain\Orders\Actions;

use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Orders\Models\PurchaseOrder;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Response;

/** PDF de la OC (CA-7). */
class RenderOrderPdf
{
    public function html(PurchaseOrder $order): string
    {
        abort_if($order->status === OrderStatus::Draft, 409, 'Emite la orden para generar el PDF.'); // spec 046 · CA-10
        $order->loadMissing(['company', 'supplier', 'items', 'purchaseRequest' => fn ($q) => $q->withoutGlobalScopes(), 'creator']);

        return view('pdf.purchase-order', ['order' => $order])->render();
    }

    public function download(PurchaseOrder $order): Response
    {
        return Pdf::loadHTML($this->html($order))->setPaper('letter')->download("{$order->folio}.pdf");
    }
}
