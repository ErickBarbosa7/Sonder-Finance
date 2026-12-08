<?php

namespace App\Domain\Sourcing\Actions;

use App\Domain\Sourcing\Enums\QuotationStatus;
use App\Domain\Sourcing\Enums\RfqStatus;
use App\Domain\Sourcing\Models\Quotation;
use App\Domain\Sourcing\Models\Rfq;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

class AwardRfq
{
    public function __construct(private CurrentCompany $current) {}

    public function handle(Rfq $rfq, Quotation $winner, User $by, ?string $reason): void
    {
        abort_unless($winner->rfq_id === $rfq->id, 404);
        abort_if($winner->status === QuotationStatus::Withdrawn, 409, 'Este proveedor ya no puede surtir este pedido. Elige otra cotización.'); // 071 · CA-7
        // 071 · CA-8: al elegir de nuevo tras un rechazo, solo se avisa al nuevo ganador.
        $reaward = $rfq->quotations()->where('status', QuotationStatus::Withdrawn->value)->exists();

        DB::transaction(function () use ($rfq, $winner, $by, $reason) {
            $rfq->transitionTo(RfqStatus::Awarded, $by, $reason);
            $rfq->update(['awarded_quotation_id' => $winner->id]);
            $rfq->quotations()->whereKeyNot($winner->id)->where('status', '!=', QuotationStatus::Withdrawn->value)
                ->update(['status' => QuotationStatus::Discarded->value]);
            $winner->update(['status' => QuotationStatus::Selected]);
        });

        $companyModel = $this->current->require();
        $company = $companyModel->name;
        foreach ($rfq->quotations()->with('supplier.activeUsers')->get() as $q) {
            $won = $q->id === $winner->id;
            if ($reaward && ! $won) {
                continue;
            }
            Notification::send($q->supplier->activeUsers, (new AppNotification(
                $won ? 'quotation_selected' : 'quotation_discarded',
                $won ? "¡{$company} eligió tu cotización! ({$rfq->folio})" : "Resultado de la cotización {$rfq->folio}",
                [$won ? 'Pronto recibirás la orden de compra.' : "{$company} eligió otra propuesta. ¡Gracias por participar!"],
                AppNotification::SUPPLIERS, "/rfqs/{$rfq->id}", $companyModel->id,
            ))->withMail('Ver detalle'));
        }
    }
}
