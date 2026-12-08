<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Orders\Actions\DeclineOrder;
use App\Domain\Orders\Actions\RenderOrderPdf;
use App\Domain\Orders\Enums\OrderDeclineReason;
use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Http\Controllers\Controller;
use App\Http\Resources\PurchaseOrderResource;
use App\Support\Notifications\AppNotification;
use App\Support\Tenancy\CurrentSupplier;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

/** Órdenes de compra vistas por el proveedor. Solo las suyas. */
class SupplierOrderController extends Controller
{
    public function __construct(private CurrentSupplier $current) {}

    public function index(): AnonymousResourceCollection
    {
        return PurchaseOrderResource::collection(
            $this->query()->with(['company', 'purchaseRequest' => fn ($q) => $q->withoutGlobalScopes()])->latest('id')->get(),
        );
    }

    public function show(int $order): PurchaseOrderResource
    {
        return new PurchaseOrderResource($this->find($order));
    }

    /** CA-3 / RN-3: el proveedor solo avanza un paso a la vez. */
    public function advance(Request $request, int $order): PurchaseOrderResource
    {
        $model = $this->find($order);
        $data = $request->validate([
            'status' => ['required', Rule::enum(OrderStatus::class)],
            'note' => ['nullable', 'string', 'max:300'], // 022 · CA-3: nota de entrega (ej. número de guía)
        ], ['note.max' => 'La nota puede tener hasta 300 caracteres.']);
        $to = OrderStatus::from($data['status']);
        abort_unless($model->status->nextForSupplier() === $to, 409, 'No puedes cambiar la orden a ese estado.');
        $note = $to === OrderStatus::Delivered ? trim((string) ($data['note'] ?? '')) ?: null : null;

        $model->transitionTo($to, $request->user(), $note);

        if (in_array($to, [OrderStatus::Accepted, OrderStatus::Delivered], true)) {
            $supplier = $this->current->require();
            $model->creator()->firstOrFail()->notify(new AppNotification(
                $to === OrderStatus::Accepted ? 'order_accepted' : 'order_delivered',
                $to === OrderStatus::Accepted ? "{$supplier->name} aceptó la orden {$model->folio}" : "{$supplier->name} entregó la orden {$model->folio}",
                [$to === OrderStatus::Accepted ? 'El proveedor ya trabaja en tu pedido.' : 'Registra lo recibido para cerrar la orden.', ...($note ? ["Nota de entrega: {$note}"] : [])],
                AppNotification::BUSINESS, "/ordenes/{$model->id}", $model->company_id,
            ));
        }

        return new PurchaseOrderResource($this->find($order));
    }

    /** Spec 071 · CA-2, CA-3: el proveedor no puede surtir una orden que aún no acepta. */
    public function decline(Request $request, int $order, DeclineOrder $decline): PurchaseOrderResource
    {
        $model = $this->find($order);
        $data = $request->validate([
            'reason' => ['required', Rule::enum(OrderDeclineReason::class)],
            'note' => ['nullable', 'string', 'max:300', 'required_if:reason,'.OrderDeclineReason::Other->value],
        ], [
            'reason.required' => 'Elige un motivo.',
            'note.required_if' => 'Cuéntale a la empresa el motivo.',
            'note.max' => 'El motivo puede tener hasta 300 caracteres.',
        ]);
        $note = trim((string) ($data['note'] ?? '')) ?: null;

        $decline->handle($model, $this->current->require(), $request->user(), OrderDeclineReason::from($data['reason']), $note);

        return new PurchaseOrderResource($this->find($order));
    }

    public function pdf(int $order, RenderOrderPdf $pdf): Response
    {
        return $pdf->download($this->find($order));
    }

    /** @return Builder<PurchaseOrder> */
    private function query()
    {
        return PurchaseOrder::withoutGlobalScopes()->issued()->where('supplier_id', $this->current->require()->id);
    }

    private function find(int $id): PurchaseOrder
    {
        return $this->query()
            ->with(['company', 'supplier', 'items', 'creator', 'statusHistory.user', 'receipts.items', 'receipts.receiver',
                'purchaseRequest' => fn ($q) => $q->withoutGlobalScopes()])
            ->findOrFail($id);
    }
}
