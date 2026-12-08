<?php

namespace App\Domain\Orders\Actions;

use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Orders\Enums\ReceiptStatus;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Orders\Models\Receipt;
use App\Domain\Requests\Enums\RequestStatus;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\DB;
use App\Support\Units\Unit;
use Illuminate\Validation\ValidationException;

/** Registra lo recibido (CA-4) y cierra la OC cuando todo llegó (CA-5). */
class RegisterReceipt
{
    /**
     * @param  list<array{purchase_order_item_id: int, quantity: numeric}>  $lines
     */
    public function handle(PurchaseOrder $order, User $by, array $lines, ?string $notes): Receipt
    {
        abort_if($order->status === OrderStatus::Draft, 409, 'Emite la orden antes de registrar recepciones.');
        abort_unless($order->status->isOpen(), 409, 'La orden ya está cerrada.');
        abort_unless($order->status->canReceive(), 409, 'El proveedor aún no marca la orden como entregada.');

        $receipt = DB::transaction(function () use ($order, $by, $lines, $notes) {
            $items = $order->items()->lockForUpdate()->get()->keyBy('id');
            $lines = array_filter($lines, fn ($l) => (float) $l['quantity'] > 0); // Conserva índices para los errores por campo.
            if ($lines === []) {
                throw ValidationException::withMessages(['items' => 'Registra al menos una cantidad recibida.']);
            }

            foreach ($lines as $i => $line) {
                $item = $items->get($line['purchase_order_item_id']);
                if (! $item) {
                    throw ValidationException::withMessages(["items.$i.purchase_order_item_id" => 'El artículo no pertenece a la orden.']);
                }
                if ($error = Unit::quantityError($item->unit, $line['quantity'], $item->description)) { // Spec 076.
                    throw ValidationException::withMessages(["items.$i.quantity" => $error]);
                }
                if ((float) $line['quantity'] > $item->pending()) {
                    throw ValidationException::withMessages(["items.$i.quantity" => "Solo faltan {$item->pending()} {$item->unit}."]);
                }
            }

            $receipt = $order->receipts()->create(['received_by' => $by->id, 'status' => ReceiptStatus::Partial, 'notes' => $notes]);
            foreach ($lines as $line) {
                $receipt->items()->create($line);
                $item = $items->get($line['purchase_order_item_id']);
                $item->update(['received_quantity' => (float) $item->received_quantity + (float) $line['quantity']]);
            }

            $complete = $items->every(fn ($item) => $item->pending() <= 0);
            $receipt->update(['status' => $complete ? ReceiptStatus::Complete : ReceiptStatus::Partial]);

            if ($complete) {
                $order->transitionTo(OrderStatus::Closed, $by, 'Se recibió todo lo ordenado.');
                $order->purchaseRequest()->firstOrFail()
                    ->transitionTo(RequestStatus::Completed, $by, "Se recibió todo de {$order->folio}.");
            } else {
                $order->recordStatus($order->status, $order->status, $by, 'Recepción parcial registrada.');
            }

            return $receipt;
        });

        if ($receipt->status === ReceiptStatus::Complete) {
            $request = $order->purchaseRequest()->with('requester')->firstOrFail();
            $request->requester->notify((new AppNotification(
                'order_completed',
                "Tu solicitud {$request->folio} ya fue recibida",
                ["Llegó todo lo de: {$request->title}."],
                AppNotification::BUSINESS, "/solicitudes/{$request->id}", $order->company_id,
            ))->withMail('Ver solicitud'));
        }

        return $receipt;
    }
}
