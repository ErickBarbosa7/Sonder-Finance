<?php

namespace App\Domain\Sourcing\Actions;

use App\Domain\Sourcing\Enums\QuotationStatus;
use App\Domain\Sourcing\Enums\RfqStatus;
use App\Domain\Sourcing\Models\Quotation;
use App\Domain\Sourcing\Models\Rfq;
use App\Domain\Sourcing\Notifications\SourcingMail;
use App\Models\User;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

class AwardRfq
{
    public function __construct(private CurrentCompany $current) {}

    public function handle(Rfq $rfq, Quotation $winner, User $by, ?string $reason): void
    {
        abort_unless($winner->rfq_id === $rfq->id, 404);

        DB::transaction(function () use ($rfq, $winner, $by, $reason) {
            $rfq->transitionTo(RfqStatus::Awarded, $by, $reason);
            $rfq->update(['awarded_quotation_id' => $winner->id]);
            $rfq->quotations()->whereKeyNot($winner->id)->update(['status' => QuotationStatus::Discarded->value]);
            $winner->update(['status' => QuotationStatus::Selected]);
        });

        $company = $this->current->require()->name;
        foreach ($rfq->quotations()->with('supplier.users')->get() as $q) {
            $won = $q->id === $winner->id;
            Notification::send($q->supplier->users, new SourcingMail(
                $won ? 'quotation_selected' : 'quotation_discarded',
                $won ? "¡{$company} eligió tu cotización! ({$rfq->folio})" : "Resultado de la cotización {$rfq->folio}",
                [$won ? 'Pronto recibirás la orden de compra.' : "{$company} eligió otra propuesta. ¡Gracias por participar!"],
                'Ver detalle',
                config('app.suppliers_url')."/rfqs/{$rfq->id}",
            ));
        }
    }
}
