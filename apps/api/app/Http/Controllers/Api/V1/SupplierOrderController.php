<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Orders\Actions\RenderOrderPdf;
use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Http\Controllers\Controller;
use App\Http\Resources\PurchaseOrderResource;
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
        $data = $request->validate(['status' => ['required', Rule::enum(OrderStatus::class)]]);
        $to = OrderStatus::from($data['status']);
        abort_unless($model->status->nextForSupplier() === $to, 409, 'No puedes cambiar la orden a ese estado.');

        $model->transitionTo($to, $request->user());

        return new PurchaseOrderResource($this->find($order));
    }

    public function pdf(int $order, RenderOrderPdf $pdf): Response
    {
        return $pdf->download($this->find($order));
    }

    /** @return Builder<PurchaseOrder> */
    private function query()
    {
        return PurchaseOrder::withoutGlobalScopes()->where('supplier_id', $this->current->require()->id);
    }

    private function find(int $id): PurchaseOrder
    {
        return $this->query()
            ->with(['company', 'supplier', 'items', 'creator', 'statusHistory.user',
                'purchaseRequest' => fn ($q) => $q->withoutGlobalScopes()])
            ->findOrFail($id);
    }
}
