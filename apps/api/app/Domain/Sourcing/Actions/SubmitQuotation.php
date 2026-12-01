<?php

namespace App\Domain\Sourcing\Actions;

use App\Domain\Sourcing\Enums\InviteStatus;
use App\Domain\Sourcing\Enums\QuotationStatus;
use App\Domain\Sourcing\Models\Quotation;
use App\Domain\Sourcing\Models\Rfq;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SubmitQuotation
{
    /**
     * @param  array{tax_rate: numeric, delivery_days: int, payment_terms: string, valid_until: string, notes?: string|null, items: list<array{purchase_request_item_id: int, unit_price: numeric, notes?: string|null}>}  $data
     */
    public function handle(Rfq $rfq, Supplier $supplier, User $by, array $data): Quotation
    {
        abort_unless($rfq->isAcceptingQuotes(), 409, 'La fecha límite para cotizar ya pasó.');
        abort_if($rfq->quotations()->where('supplier_id', $supplier->id)->exists(), 409, 'Ya enviaste una cotización para esta solicitud.');

        $requestItems = $rfq->purchaseRequest()->firstOrFail()->items()->get()->keyBy('id');
        $prices = collect($data['items'])->keyBy('purchase_request_item_id');

        // RN-4: precio para todos los artículos.
        if ($requestItems->keys()->diff($prices->keys())->isNotEmpty() || $prices->keys()->diff($requestItems->keys())->isNotEmpty()) {
            throw ValidationException::withMessages(['items' => 'Cotiza todos los artículos de la solicitud.']);
        }

        $subtotal = $requestItems->sum(fn ($item) => (float) $item->quantity * (float) $prices[$item->id]['unit_price']);
        $taxRate = (float) $data['tax_rate'];
        $tax = round($subtotal * $taxRate / 100, 2);

        $quotation = DB::transaction(function () use ($rfq, $supplier, $by, $data, $requestItems, $prices, $subtotal, $taxRate, $tax) {
            $q = $rfq->quotations()->create([
                'supplier_id' => $supplier->id,
                'submitted_by' => $by->id,
                'status' => QuotationStatus::Submitted,
                'subtotal' => round($subtotal, 2),
                'tax_rate' => $taxRate,
                'tax' => $tax,
                'total' => round($subtotal + $tax, 2),
                'delivery_days' => $data['delivery_days'],
                'payment_terms' => $data['payment_terms'],
                'valid_until' => $data['valid_until'],
                'notes' => $data['notes'] ?? null,
            ]);
            foreach ($requestItems as $item) {
                $q->items()->create([
                    'purchase_request_item_id' => $item->id,
                    'quantity' => $item->quantity,
                    'unit_price' => $prices[$item->id]['unit_price'],
                    'notes' => $prices[$item->id]['notes'] ?? null,
                ]);
            }
            $rfq->suppliers()->updateExistingPivot($supplier->id, ['status' => InviteStatus::Quoted->value, 'responded_at' => now()]);

            return $q;
        });

        $creator = $rfq->creator()->first();
        $creator?->notify((new AppNotification(
            'quotation_received',
            "{$supplier->name} envió su cotización ({$rfq->folio})",
            ['Total: $'.number_format((float) $quotation->total, 2).' MXN · entrega en '.$quotation->delivery_days.' días.'],
            AppNotification::BUSINESS, "/cotizaciones/{$rfq->id}", $rfq->company_id,
        ))->withMail('Comparar cotizaciones'));

        return $quotation;
    }
}
