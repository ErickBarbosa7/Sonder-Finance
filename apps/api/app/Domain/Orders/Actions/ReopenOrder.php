<?php

namespace App\Domain\Orders\Actions;

use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Orders\Enums\ReceiptStatus;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Requests\Enums\RequestStatus;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use App\Support\Units\Unit;
use Illuminate\Validation\ValidationException;

/**
 * Reabre una OC cerrada al estado que tenía antes de cerrarse (spec 006 · CA-8) y deja pendiente
 * lo que no llegó (spec 058). También corrige una OC abierta que ya está recibida por completo.
 */
class ReopenOrder
{
    /**
     * @param  list<array{purchase_order_item_id: int, quantity: numeric}>  $returns  Cantidad que no llegó por artículo.
     */
    public function handle(PurchaseOrder $order, User $by, string $reason, array $returns = []): PurchaseOrder
    {
        $wasClosed = $order->status === OrderStatus::Closed;
        $shortfalls = [];

        DB::transaction(function () use ($order, $by, $reason, $returns, $wasClosed, &$shortfalls) {
            $items = $order->items()->lockForUpdate()->get()->keyBy('id');
            $fullyReceived = $items->every(fn ($item) => $item->pending() <= 0);
            abort_unless(
                $wasClosed || ($order->status->isOpen() && $fullyReceived),
                409,
                'Solo se puede reabrir una orden cerrada o corregir una orden ya recibida por completo.',
            );

            $returns = array_filter($returns, fn ($l) => (float) $l['quantity'] > 0); // Conserva índices para los errores por campo.
            foreach ($returns as $i => $line) {
                $item = $items->get($line['purchase_order_item_id']);
                if (! $item) {
                    throw ValidationException::withMessages(["items.$i.purchase_order_item_id" => 'El artículo no pertenece a la orden.']);
                }
                if ($error = Unit::quantityError($item->unit, $line['quantity'], $item->description)) { // Spec 076.
                    throw ValidationException::withMessages(["items.$i.quantity" => $error]);
                }
                if ((float) $line['quantity'] > (float) $item->received_quantity) {
                    throw ValidationException::withMessages(["items.$i.quantity" => "Solo hay {$item->received_quantity} {$item->unit} recibidas."]);
                }
            }

            $returned = collect($returns)->groupBy('purchase_order_item_id')->map(fn ($g) => (float) $g->sum('quantity'));
            $hasPending = $items->contains(fn ($item) => round($item->pending() + $returned->get($item->id, 0), 2) > 0);
            if (! $hasPending) {
                throw ValidationException::withMessages(['items' => 'Indica qué cantidad no llegó para poder reabrir la orden.']);
            }

            if ($returns !== []) {
                $adjustment = $order->receipts()->create(['received_by' => $by->id, 'status' => ReceiptStatus::Adjustment, 'notes' => $reason]);
                foreach ($returns as $line) {
                    $item = $items->get($line['purchase_order_item_id']);
                    $adjustment->items()->create(['purchase_order_item_id' => $item->id, 'quantity' => -(float) $line['quantity']]);
                    $item->update(['received_quantity' => (float) $item->received_quantity - (float) $line['quantity']]);
                    $shortfalls[] = (float) $line['quantity']." {$item->unit} de {$item->description}";
                }
            }

            if (! $wasClosed) {
                // Spec 072: si ya estaba entregada y ahora falta algo, vuelve a "En proceso" para que el proveedor la reenvíe.
                $order->status === OrderStatus::Delivered
                    ? $order->transitionTo(OrderStatus::InProgress, $by, "Recepción corregida: {$reason}")
                    : $order->recordStatus($order->status, $order->status, $by, "Recepción corregida: {$reason}");

                return;
            }

            $previous = $order->statusHistory()
                ->where('to_status', OrderStatus::Closed->value)
                ->latest('id')->value('from_status');
            $target = OrderStatus::tryFrom((string) $previous) ?? OrderStatus::Accepted;
            if ($target === OrderStatus::Closed) {
                $target = OrderStatus::Accepted;
            }
            // Spec 072: con faltantes, "Entregada" no le deja al proveedor ningún paso; vuelve a "En proceso".
            if ($target === OrderStatus::Delivered) {
                $target = OrderStatus::InProgress;
            }

            $order->transitionTo($target, $by, "Orden reabierta: {$reason}");

            $request = $order->purchaseRequest()->firstOrFail();
            if ($request->status === RequestStatus::Completed) {
                $request->transitionTo(RequestStatus::Ordered, $by, "Se reabrió la orden {$order->folio}.");
            }
        });

        $order->loadMissing('supplier');
        Notification::send($order->supplier->activeUsers()->get(), (new AppNotification(
            'order_reopened',
            $wasClosed ? "La orden de compra {$order->folio} se reabrió" : "Se corrigió la recepción de la orden {$order->folio}",
            ["Motivo: {$reason}", ...($shortfalls ? ['Falta por entregar: '.implode(', ', $shortfalls).'.'] : []), 'Cuando lo envíes, márcala de nuevo como entregada.'],
            AppNotification::SUPPLIERS, "/ordenes/{$order->id}", $order->company_id,
        ))->withMail('Ver orden'));

        return $order->refresh();
    }
}
