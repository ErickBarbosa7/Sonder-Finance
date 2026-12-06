<?php

namespace App\Domain\Sourcing\Actions;

use App\Domain\Suppliers\Notifications\SupplierOnboarded;
use Illuminate\Support\Facades\Password;
use App\Domain\Requests\Enums\RequestStatus;
use App\Domain\Requests\Models\PurchaseRequest;
use App\Domain\Sourcing\Enums\RfqStatus;
use App\Domain\Sourcing\Models\Rfq;
use App\Domain\Suppliers\Enums\LinkStatus;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Folio\Folio;
use App\Support\Notifications\AppNotification;
use App\Support\Status\InvalidTransition;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;

class CreateRfq
{
    public function __construct(private CurrentCompany $current) {}

    /**
     * @param  array{purchase_request_id: int, due_at: string, notes?: string|null, supplier_ids: list<int>}  $data
     */
    public function handle(User $buyer, array $data): Rfq
    {
        $company = $this->current->require();
        $request = PurchaseRequest::findOrFail($data['purchase_request_id']);

        if ($request->status !== RequestStatus::Approved) {
            throw InvalidTransition::between($request->status, RequestStatus::InSourcing);
        }

        // Spec 046: con un borrador de orden la solicitud ya está comprometida; se emite o se elimina el borrador.
        abort_if($request->purchaseOrder()->exists(), 409, 'Esta solicitud ya tiene un borrador de orden de compra. Emítelo o elimínalo para pedir cotizaciones.');

        // CA-9 / CA-7 de 004: solo proveedores con vínculo activo.
        $activeIds = $company->suppliers()->where('company_supplier.status', LinkStatus::Active->value)
            ->whereIn('suppliers.id', $data['supplier_ids'])->pluck('suppliers.id')->all();
        $invalid = array_diff($data['supplier_ids'], $activeIds);
        if ($invalid !== []) {
            throw ValidationException::withMessages(['supplier_ids' => 'Solo puedes invitar proveedores activos de tu empresa.']);
        }

        $rfq = DB::transaction(function () use ($company, $buyer, $request, $data) {
            $rfq = Rfq::create([
                'purchase_request_id' => $request->id,
                'created_by' => $buyer->id,
                'folio' => Folio::next($company->id, 'RFQ'),
                'due_at' => $data['due_at'],
                'notes' => $data['notes'] ?? null,
                'status' => RfqStatus::Open,
            ]);
            $rfq->suppliers()->attach($data['supplier_ids']);
            $rfq->recordStatus(null, RfqStatus::Open, $buyer);
            $request->transitionTo(RequestStatus::InSourcing, $buyer, "Se solicitaron cotizaciones ({$rfq->folio}).");

            return $rfq;
        });

        $suppliers = Supplier::with(['users', 'activeUsers'])->whereIn('id', $data['supplier_ids'])->get();
        foreach ($suppliers as $supplier) {
            // 012 · CA-9: si aún no activa su cuenta, el correo le pide crear contraseña y lo lleva a la RFQ.
            if ($supplier->pendingActivation()) {
                $contact = $supplier->users->first();
                $contact?->notify(new SupplierOnboarded($company, Password::broker()->createToken($contact), [
                    'path' => "/rfqs/{$rfq->id}", 'folio' => $rfq->folio, 'title' => $request->title,
                ]));
                continue;
            }
            Notification::send($supplier->activeUsers, (new AppNotification(
                'rfq_received',
                "{$company->name} te solicita una cotización ({$rfq->folio})",
                ["{$company->name} quiere cotizar: {$request->title}.", 'Fecha límite: '.$rfq->due_at->translatedFormat('j \d\e F, H:i').'.'],
                AppNotification::SUPPLIERS, "/rfqs/{$rfq->id}", $company->id,
            ))->withMail('Cotizar ahora'));
        }

        return $rfq;
    }
}
