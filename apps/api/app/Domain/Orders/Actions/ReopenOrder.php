<?php

namespace App\Domain\Orders\Actions;

use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Requests\Enums\RequestStatus;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

/** Reabre una OC cerrada al estado que tenía antes de cerrarse (spec 006 · CA-8). */
class ReopenOrder
{
    public function handle(PurchaseOrder $order, User $by, string $reason): PurchaseOrder
    {
        abort_unless($order->status === OrderStatus::Closed, 409, 'Solo se puede reabrir una orden cerrada.');

        DB::transaction(function () use ($order, $by, $reason) {
            $previous = $order->statusHistory()
                ->where('to_status', OrderStatus::Closed->value)
                ->latest('id')->value('from_status');
            $target = OrderStatus::tryFrom((string) $previous) ?? OrderStatus::Accepted;
            if ($target === OrderStatus::Closed) {
                $target = OrderStatus::Accepted;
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
            "La orden de compra {$order->folio} se reabrió",
            ["Motivo: {$reason}"],
            AppNotification::SUPPLIERS, "/ordenes/{$order->id}", $order->company_id,
        ))->withMail('Ver orden'));

        return $order->refresh();
    }
}
