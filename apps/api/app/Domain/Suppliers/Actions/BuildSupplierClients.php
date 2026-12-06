<?php

namespace App\Domain\Suppliers\Actions;

use App\Domain\Companies\Models\Company;
use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Sourcing\Enums\QuotationStatus;
use App\Domain\Sourcing\Models\Quotation;
use App\Domain\Sourcing\Models\Rfq;
use App\Domain\Suppliers\Enums\LinkStatus;
use App\Domain\Suppliers\Models\CompanySupplier;
use App\Domain\Suppliers\Models\Supplier;

/** Spec 024: cifras y detalle de la relación del proveedor con cada cliente. Todo se filtra por el proveedor en sesión (CA-4). */
class BuildSupplierClients
{
    private const OPEN_ORDERS = [OrderStatus::Issued, OrderStatus::Accepted, OrderStatus::InProgress];

    /**
     * Cifras de todos los clientes en pocas consultas agrupadas.
     *
     * @return array<int, array{rfqs_received: int, quotations_won: int, orders_open: int}> por company_id
     */
    public function stats(Supplier $supplier): array
    {
        $rfqs = Rfq::withoutGlobalScopes()
            ->whereHas('suppliers', fn ($q) => $q->where('suppliers.id', $supplier->id))
            ->selectRaw('company_id, count(*) as total')->groupBy('company_id')->pluck('total', 'company_id');

        $won = Quotation::query()->join('rfqs', 'rfqs.id', '=', 'quotations.rfq_id')
            ->where('quotations.supplier_id', $supplier->id)->where('quotations.status', QuotationStatus::Selected->value)
            ->selectRaw('rfqs.company_id as company_id, count(*) as total')->groupBy('rfqs.company_id')->pluck('total', 'company_id');

        $orders = PurchaseOrder::withoutGlobalScopes()->where('supplier_id', $supplier->id)
            ->whereIn('status', array_map(fn (OrderStatus $s) => $s->value, self::OPEN_ORDERS))
            ->selectRaw('company_id, count(*) as total')->groupBy('company_id')->pluck('total', 'company_id');

        $out = [];
        foreach ($rfqs->keys()->merge($won->keys())->merge($orders->keys())->unique() as $companyId) {
            $out[(int) $companyId] = [
                'rfqs_received' => (int) ($rfqs[$companyId] ?? 0),
                'quotations_won' => (int) ($won[$companyId] ?? 0),
                'orders_open' => (int) ($orders[$companyId] ?? 0),
            ];
        }

        return $out;
    }

    /** @return array{rfqs_received: int, quotations_won: int, orders_open: int} */
    public static function emptyStats(): array
    {
        return ['rfqs_received' => 0, 'quotations_won' => 0, 'orders_open' => 0];
    }

    /**
     * Detalle de un cliente: solo existe si hay un vínculo con esta empresa (CA-3, CA-4).
     *
     * @return array<string, mixed>
     */
    public function detail(Supplier $supplier, int $companyId): array
    {
        $link = CompanySupplier::where('supplier_id', $supplier->id)->where('company_id', $companyId)
            ->where('status', '!=', LinkStatus::Requested->value)->firstOrFail();
        $company = Company::findOrFail($companyId);

        $rfqs = Rfq::withoutGlobalScopes()->where('company_id', $companyId)
            ->whereHas('suppliers', fn ($q) => $q->where('suppliers.id', $supplier->id))
            ->with(['purchaseRequest' => fn ($q) => $q->withoutGlobalScopes(),
                'suppliers' => fn ($q) => $q->where('suppliers.id', $supplier->id),
                'quotations' => fn ($q) => $q->where('supplier_id', $supplier->id)])
            ->latest('id')->get();

        $orders = PurchaseOrder::withoutGlobalScopes()->issued()->where('company_id', $companyId)->where('supplier_id', $supplier->id)
            ->with(['purchaseRequest' => fn ($q) => $q->withoutGlobalScopes()])->latest('id')->get();

        return [
            'company' => ['id' => $company->id, 'name' => $company->name, 'city' => $company->city],
            'link_status' => $link->status->value,
            'since' => ($link->responded_at ?? $link->invited_at)?->toIso8601String(),
            'stats' => $this->stats($supplier)[$companyId] ?? self::emptyStats(),
            'rfqs' => $rfqs->map(function (Rfq $r) {
                $quote = $r->quotations->first();

                return [
                    'id' => $r->id, 'folio' => $r->folio, 'title' => $r->purchaseRequest->title, 'status' => $r->status->value,
                    'due_at' => $r->due_at->toIso8601String(), 'accepting_quotes' => $r->isAcceptingQuotes(),
                    'invite_status' => $r->suppliers->first()?->getRelation('invite')->status->value,
                    'quotation' => $quote ? ['id' => $quote->id, 'status' => $quote->status->value, 'total' => $quote->total, 'revised_at' => $quote->revised_at?->toIso8601String()] : null,
                ];
            })->values()->all(),
            'orders' => $orders->map(fn (PurchaseOrder $o) => [
                'id' => $o->id, 'folio' => $o->folio, 'title' => $o->purchaseRequest->title, 'status' => $o->status->value,
                'total' => $o->total, 'created_at' => $o->created_at->toIso8601String(),
            ])->values()->all(),
        ];
    }
}
