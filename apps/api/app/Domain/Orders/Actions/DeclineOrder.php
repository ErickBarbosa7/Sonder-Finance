<?php

namespace App\Domain\Orders\Actions;

use App\Domain\Orders\Enums\OrderDeclineReason;
use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Requests\Enums\RequestStatus;
use App\Domain\Sourcing\Enums\QuotationStatus;
use App\Domain\Sourcing\Enums\RfqStatus;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\DB;

/**
 * Spec 071: el proveedor no puede surtir una orden emitida.
 * La orden queda rechazada, la cotización ya no se puede elegir y la solicitud regresa
 * para que la empresa elija otra cotización o vuelva a cotizar.
 */
class DeclineOrder
{
    public function handle(PurchaseOrder $order, Supplier $supplier, User $by, OrderDeclineReason $reason, ?string $note): PurchaseOrder
    {
        abort_unless($order->status === OrderStatus::Issued, 409, 'Solo puedes rechazar una orden que aún no aceptas.'); // RN-1 · CA-4

        $detail = $reason === OrderDeclineReason::Other ? (string) $note : $reason->label().($note ? ": {$note}" : '');

        DB::transaction(function () use ($order, $by, $reason, $note, $detail) {
            $order->update(['decline_reason' => $reason->value, 'decline_note' => $note]);
            $order->transitionTo(OrderStatus::Declined, $by, $detail);

            $request = $order->purchaseRequest()->firstOrFail();
            $quotation = $order->quotation()->with('rfq')->first();

            if ($quotation) {
                // CA-7, CA-10: la RFQ se reabre para elegir otra; las descartadas vuelven a estar disponibles.
                $quotation->update(['status' => QuotationStatus::Withdrawn]);
                $rfq = $quotation->rfq;
                $rfq->quotations()->where('status', QuotationStatus::Discarded->value)->update(['status' => QuotationStatus::Submitted->value]);
                $rfq->update(['awarded_quotation_id' => null]);
                $rfq->transitionTo(RfqStatus::Open, $by, "{$order->folio}: el proveedor no puede surtir.");
                $request->transitionTo(RequestStatus::InSourcing, $by, "El proveedor no puede surtir {$order->folio}.");
            } else {
                $request->transitionTo(RequestStatus::Approved, $by, "El proveedor no puede surtir {$order->folio}.");
            }
        });

        // CA-5
        $order->creator()->firstOrFail()->notify(new AppNotification(
            'order_declined',
            "{$supplier->name} no puede surtir la orden {$order->folio}",
            ["Motivo: {$detail}", 'Elige otra cotización o vuelve a cotizar.'],
            AppNotification::BUSINESS, "/ordenes/{$order->id}", $order->company_id,
        ));

        return $order;
    }
}
