<?php

namespace App\Domain\Sourcing\Actions;

use App\Domain\Sourcing\Enums\InviteStatus;
use App\Domain\Sourcing\Enums\QuotationSource;
use App\Domain\Sourcing\Enums\QuotationStatus;
use App\Domain\Sourcing\Enums\RfqStatus;
use App\Domain\Sourcing\Models\Quotation;
use App\Domain\Sourcing\Models\Rfq;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SubmitQuotation
{
    /**
     * Portal del proveedor (005) o captura por compras (012). Con `$capture`, quien registra es el comprador.
     * Si compras ya la capturó, el proveedor puede corregirla desde su portal mientras la RFQ siga abierta (012 · CA-5).
     *
     * @param  array{tax_rate: numeric, delivery_days: int, payment_terms: string, valid_until: string, notes?: string|null, items: list<array{purchase_request_item_id: int, unit_price: numeric, notes?: string|null}>}  $data
     * @param  array{source: QuotationSource, file?: UploadedFile|null}|null  $capture
     */
    public function handle(Rfq $rfq, Supplier $supplier, User $by, array $data, ?array $capture = null): Quotation
    {
        $existing = $rfq->quotations()->where('supplier_id', $supplier->id)->first();
        if ($capture !== null) {
            abort_unless($rfq->status === RfqStatus::Open, 409, 'Esta solicitud de cotización ya no está abierta.'); // CA-6
            abort_if($existing !== null, 409, 'Este proveedor ya tiene una cotización en esta solicitud.');     // CA-5, RN-1
        } else {
            // 021 · CA-5: el proveedor corrige su cotización mientras siga abierta y antes de la fecha límite;
            // una capturada por compras se puede corregir mientras la RFQ esté abierta (012 · CA-5).
            $correcting = $existing !== null && $existing->status === QuotationStatus::Submitted
                && ($existing->captured_by_id !== null ? $rfq->status === RfqStatus::Open : $rfq->isAcceptingQuotes());
            abort_unless($correcting || $rfq->isAcceptingQuotes(), 409, 'La fecha límite para cotizar ya pasó.');
            abort_if($existing !== null && ! $correcting, 409, 'Ya no puedes modificar tu cotización para esta solicitud.');
        }

        $requestItems = $rfq->purchaseRequest()->firstOrFail()->items()->get()->keyBy('id');
        $prices = collect($data['items'])->keyBy('purchase_request_item_id');

        // RN-4: precio para todos los artículos.
        if ($requestItems->keys()->diff($prices->keys())->isNotEmpty() || $prices->keys()->diff($requestItems->keys())->isNotEmpty()) {
            throw ValidationException::withMessages(['items' => 'Cotiza todos los artículos de la solicitud.']);
        }

        $subtotal = $requestItems->sum(fn ($item) => (float) $item->quantity * (float) $prices[$item->id]['unit_price']);
        $taxRate = (float) $data['tax_rate'];
        $tax = round($subtotal * $taxRate / 100, 2);

        $quotation = DB::transaction(function () use ($rfq, $supplier, $by, $data, $requestItems, $prices, $subtotal, $taxRate, $tax, $existing, $capture) {
            $file = $capture['file'] ?? null;
            $attachment = $file !== null
                ? ['attachment_path' => $file->store("quotations/{$rfq->company_id}", 'local'), 'attachment_name' => $file->getClientOriginalName()]
                : [];
            $fields = [
                ...$attachment,
                'supplier_id' => $supplier->id,
                'submitted_by' => $by->id,
                'captured_by_id' => $capture !== null ? $by->id : null,
                'source' => $capture['source'] ?? null,
                'status' => QuotationStatus::Submitted,
                'subtotal' => round($subtotal, 2),
                'tax_rate' => $taxRate,
                'tax' => $tax,
                'total' => round($subtotal + $tax, 2),
                'delivery_days' => $data['delivery_days'],
                'payment_terms' => $data['payment_terms'],
                'valid_until' => $data['valid_until'],
                'notes' => $data['notes'] ?? null,
            ];
            if ($existing !== null) { // corrección del proveedor: se actualiza en sitio, conserva el id; al corregir deja de ser captura
                $existing->items()->delete();
                $existing->update([...$fields, 'revised_at' => now()]);
                $q = $existing;
            } else {
                $q = $rfq->quotations()->create($fields);
            }
            foreach ($requestItems as $item) {
                $q->items()->create([
                    'purchase_request_item_id' => $item->id,
                    'quantity' => $item->quantity,
                    'unit_price' => $prices[$item->id]['unit_price'],
                    'notes' => $prices[$item->id]['notes'] ?? null,
                ]);
            }
            $rfq->suppliers()->updateExistingPivot($supplier->id, ['status' => InviteStatus::Quoted->value, 'responded_at' => now()]);

            // CA-8: historial de la RFQ.
            if ($capture !== null) {
                $rfq->recordStatus(RfqStatus::Open, RfqStatus::Open, $by, "Capturó la cotización de {$supplier->name} · {$capture['source']->label()}"
                    .($rfq->isAcceptingQuotes() ? '.' : ' (después de la fecha límite).'));
            } elseif ($existing !== null) {
                $rfq->recordStatus(RfqStatus::Open, RfqStatus::Open, $by, "{$supplier->name} corrigió su cotización.");
            }

            return $q;
        });

        if ($capture !== null) {
            return $quotation;
        }
        $creator = $rfq->creator()->first();
        $creator?->notify((new AppNotification(
            'quotation_received',
            $existing !== null ? "{$supplier->name} corrigió su cotización ({$rfq->folio})" : "{$supplier->name} envió su cotización ({$rfq->folio})",
            ['Total: $'.number_format((float) $quotation->total, 2).' MXN · entrega en '.$quotation->delivery_days.' días.'],
            AppNotification::BUSINESS, "/cotizaciones/{$rfq->id}", $rfq->company_id,
        ))->withMail('Comparar cotizaciones'));

        return $quotation;
    }
}
