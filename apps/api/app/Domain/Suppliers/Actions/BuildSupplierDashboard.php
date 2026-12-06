<?php

namespace App\Domain\Suppliers\Actions;

use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Sourcing\Enums\InviteStatus;
use App\Domain\Sourcing\Enums\QuotationStatus;
use App\Domain\Sourcing\Enums\RfqStatus;
use App\Domain\Sourcing\Models\Quotation;
use App\Domain\Sourcing\Models\Rfq;
use App\Domain\Suppliers\Enums\LinkStatus;
use App\Domain\Suppliers\Models\CompanySupplier;
use App\Domain\Suppliers\Models\Supplier;
use Illuminate\Support\Collection;

/**
 * Inicio del proveedor (spec 020). Todo se filtra por el proveedor en sesión (CA-4).
 */
class BuildSupplierDashboard
{
    private const ATTENTION_LIMIT = 8;

    /** @return array<string, mixed> */
    public function handle(Supplier $supplier): array
    {
        $links = CompanySupplier::with('company')->where('supplier_id', $supplier->id)->get();
        $rfqs = $this->rfqs($supplier);

        $toQuote = $rfqs->filter(fn (Rfq $r) => $r->isAcceptingQuotes() && $r->quotations->isEmpty() && $this->inviteStatus($r) !== InviteStatus::Declined)
            ->sortBy('due_at')->values();
        $toReview = $rfqs->filter(fn (Rfq $r) => $r->status === RfqStatus::Open && $r->quotations->first()?->captured_by_id !== null)
            ->sortBy('due_at')->values();

        $orders = PurchaseOrder::withoutGlobalScopes()->issued()->where('supplier_id', $supplier->id)->with('company')->get();
        $open = $orders->filter(fn (PurchaseOrder $o) => in_array($o->status, [OrderStatus::Issued, OrderStatus::Accepted, OrderStatus::InProgress], true));
        $newOrders = $orders->filter(fn (PurchaseOrder $o) => $o->status === OrderStatus::Issued)->sortBy('id')->values();

        $resolved = Quotation::where('supplier_id', $supplier->id)
            ->whereIn('status', [QuotationStatus::Selected->value, QuotationStatus::Discarded->value])
            ->where('updated_at', '>=', now()->subDays(90))->get();
        $won = $resolved->where('status', QuotationStatus::Selected)->count();

        $pendingInvites = $links->filter(fn (CompanySupplier $l) => $l->status === LinkStatus::Invited)->values();

        return [
            'invitations_pending' => $pendingInvites->count(),
            'clients' => $links->filter(fn (CompanySupplier $l) => $l->status === LinkStatus::Active)->count(),
            'stats' => [
                'to_quote' => $toQuote->count(),
                'closing_48h' => $toQuote->filter(fn (Rfq $r) => $r->due_at->lte(now()->addHours(48)))->count(),
                'orders_to_deliver' => $open->count(),
                'won_90d' => $won,
                'resolved_90d' => $resolved->count(),
                'win_rate' => $resolved->isEmpty() ? null : (int) round($won / $resolved->count() * 100),
            ],
            'attention' => $this->attention($pendingInvites, $toQuote, $toReview, $newOrders),
            'setup' => [
                'profile' => filled($supplier->address) && filled($supplier->description),
                'categories' => count($supplier->categories ?? []) > 0,
                'first_invitation' => $links->contains(fn (CompanySupplier $l) => $l->status === LinkStatus::Active),
                'first_quotation' => Quotation::where('supplier_id', $supplier->id)->exists(),
            ],
        ];
    }

    /** CA-2: invitaciones, por cotizar (cierra primero arriba), capturadas por revisar y órdenes nuevas. */
    private function attention($invites, $toQuote, $toReview, $newOrders): array
    {
        $items = collect();
        foreach ($invites as $l) {
            $items->push(['kind' => 'invitation', 'id' => $l->id, 'title' => 'Invitación de '.$l->company->name, 'company' => $l->company->name, 'due_at' => null, 'link' => '/clientes?vista=invitaciones']);
        }
        foreach ($toQuote as $r) {
            $items->push(['kind' => 'quote', 'id' => $r->id, 'title' => $r->purchaseRequest->title, 'company' => $r->company->name, 'due_at' => $r->due_at->toIso8601String(), 'link' => "/rfqs/{$r->id}"]);
        }
        foreach ($toReview as $r) {
            $items->push(['kind' => 'review', 'id' => $r->id, 'title' => $r->purchaseRequest->title, 'company' => $r->company->name, 'due_at' => $r->due_at->toIso8601String(), 'link' => "/rfqs/{$r->id}"]);
        }
        foreach ($newOrders as $o) {
            $items->push(['kind' => 'order', 'id' => $o->id, 'title' => 'Orden '.$o->folio, 'company' => $o->company->name, 'due_at' => null, 'link' => "/ordenes/{$o->id}"]);
        }

        return $items->take(self::ATTENTION_LIMIT)->values()->all();
    }

    /** @return Collection<int, Rfq> */
    private function rfqs(Supplier $supplier)
    {
        return Rfq::withoutGlobalScopes()
            ->whereHas('suppliers', fn ($q) => $q->where('suppliers.id', $supplier->id))
            ->with(['company', 'purchaseRequest' => fn ($q) => $q->withoutGlobalScopes(),
                'suppliers' => fn ($q) => $q->where('suppliers.id', $supplier->id),
                'quotations' => fn ($q) => $q->where('supplier_id', $supplier->id)])
            ->get();
    }

    private function inviteStatus(Rfq $r): ?InviteStatus
    {
        return $r->suppliers->first()?->getRelation('invite')->status;
    }
}
