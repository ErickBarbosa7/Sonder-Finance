<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Requests\Enums\RequestStatus;
use App\Domain\Sourcing\Actions\AwardRfq;
use App\Domain\Sourcing\Actions\BuildComparison;
use App\Domain\Sourcing\Actions\CreateRfq;
use App\Domain\Sourcing\Actions\SubmitQuotation;
use App\Domain\Sourcing\Enums\QuotationSource;
use App\Domain\Suppliers\Models\Supplier;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;
use App\Domain\Sourcing\Enums\RfqStatus;
use App\Domain\Sourcing\Models\Quotation;
use App\Domain\Sourcing\Models\Rfq;
use App\Http\Controllers\Concerns\SortsAndFiltersLists;
use App\Http\Controllers\Controller;
use App\Http\Resources\RfqResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class RfqController extends Controller
{
    use SortsAndFiltersLists;

    private function authorizeBuyer(Request $request): void
    {
        /** @var User $user */
        $user = $request->user();
        abort_unless($user->hasAnyRole(['admin', 'buyer']), 403, 'Solo compradores y administradores gestionan cotizaciones.');
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $this->authorizeBuyer($request);
        $request->validate(['status' => ['nullable', Rule::enum(RfqStatus::class)], ...$this->listRules()]);

        return RfqResource::collection(
            $this->applyListFilters(Rfq::with('purchaseRequest')->withCount(['suppliers', 'quotations'])
                ->when($request->input('status'), fn ($q, $s) => $q->where('status', $s)),
                $request, DB::raw('(select title from purchase_requests where purchase_requests.id = rfqs.purchase_request_id) COLLATE "es-x-icu"'))
                ->paginate(20),
        );
    }

    public function store(Request $request, CreateRfq $create): JsonResponse
    {
        $this->authorizeBuyer($request);
        $data = $request->validate([
            'purchase_request_id' => ['required', 'integer'],
            'due_at' => ['required', 'date', 'after:now'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'supplier_ids' => ['required', 'array', 'min:1', 'max:20'],
            'supplier_ids.*' => ['integer', 'distinct'],
        ], [
            'supplier_ids.required' => 'Elige al menos un proveedor.',
            'supplier_ids.min' => 'Elige al menos un proveedor.',
            'due_at.after' => 'La fecha límite debe ser futura.',
        ]);

        /** @var array{purchase_request_id: int, due_at: string, notes?: string|null, supplier_ids: list<int>} $data */
        $rfq = $create->handle($request->user(), $data);

        return (new RfqResource($this->loadDetail($rfq)))->response()->setStatusCode(201);
    }

    public function show(Request $request, Rfq $rfq): RfqResource
    {
        $this->authorizeBuyer($request);

        return new RfqResource($this->loadDetail($rfq));
    }

    public function comparison(Request $request, Rfq $rfq, BuildComparison $build): JsonResponse
    {
        $this->authorizeBuyer($request);

        return response()->json(['data' => [
            'rfq' => new RfqResource($this->loadDetail($rfq)),
            ...$build->handle($rfq),
        ]]);
    }

    /** Spec 012 · CA-2, CA-3, CA-6, CA-7: compras captura la cotización que recibió por fuera. */
    public function capture(Request $request, Rfq $rfq, Supplier $supplier, SubmitQuotation $submit): JsonResponse
    {
        $this->authorizeBuyer($request);
        abort_unless($rfq->suppliers()->whereKey($supplier->id)->exists(), 404, 'Este proveedor no está invitado a esta solicitud de cotización.');

        $data = $request->validate([
            'source' => ['required', Rule::enum(QuotationSource::class)],
            'file' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'tax_rate' => ['required', 'numeric', 'in:0,8,16'],
            'delivery_days' => ['required', 'integer', 'between:0,365'],
            'payment_terms' => ['required', 'string', 'max:120'],
            'valid_until' => ['required', 'date', 'after_or_equal:today'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.purchase_request_item_id' => ['required', 'integer', 'distinct'],
            'items.*.unit_price' => ['required', 'numeric', 'decimal:0,2', 'gt:0', 'max:99999999'],
        ], [
            'items.*.unit_price.gt' => 'El precio debe ser mayor a 0.',
            'items.*.unit_price.required' => 'Escribe el precio.',
            'file.max' => 'El archivo no puede pesar más de 10 MB.',
            'file.mimes' => 'Adjunta un PDF o una imagen (JPG, PNG).',
            'valid_until.after_or_equal' => 'La vigencia no puede ser anterior a hoy.',
        ]);

        /** @var array{tax_rate: numeric, delivery_days: int, payment_terms: string, valid_until: string, notes?: string|null, items: list<array{purchase_request_item_id: int, unit_price: numeric}>} $data */
        $quotation = $submit->handle($rfq, $supplier, $request->user(), $data, [
            'source' => QuotationSource::from($request->string('source')->toString()),
            'file' => $request->file('file'),
        ]);

        return response()->json(['data' => ['id' => $quotation->id, 'total' => $quotation->total], 'message' => "Capturamos la cotización de {$supplier->name}."], 201);
    }

    /** Spec 012 · CA-4, RN-3: archivo privado, solo usuarios de la empresa. */
    public function attachment(Request $request, Rfq $rfq, Quotation $quotation): StreamedResponse
    {
        $this->authorizeBuyer($request);
        abort_unless($quotation->rfq_id === $rfq->id && $quotation->attachment_path, 404);

        return Storage::disk('local')->download($quotation->attachment_path, $quotation->attachment_name ?? 'cotizacion');
    }

    public function award(Request $request, Rfq $rfq, AwardRfq $award): RfqResource
    {
        $this->authorizeBuyer($request);
        $data = $request->validate([
            'quotation_id' => ['required', 'integer'],
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);
        $quotation = Quotation::where('rfq_id', $rfq->id)->findOrFail($data['quotation_id']);

        $award->handle($rfq, $quotation, $request->user(), $data['reason'] ?? null);

        return new RfqResource($this->loadDetail($rfq->refresh()));
    }

    public function cancel(Request $request, Rfq $rfq): RfqResource
    {
        $this->authorizeBuyer($request);
        $data = $request->validate(['reason' => ['nullable', 'string', 'max:1000']]);

        DB::transaction(function () use ($rfq, $request, $data) {
            $rfq->transitionTo(RfqStatus::Cancelled, $request->user(), $data['reason'] ?? null);
            $rfq->purchaseRequest()->firstOrFail()
                ->transitionTo(RequestStatus::Approved, $request->user(), "Se canceló {$rfq->folio}.");
        });

        return new RfqResource($this->loadDetail($rfq->refresh()));
    }

    private function loadDetail(Rfq $rfq): Rfq
    {
        return $rfq->load(['purchaseRequest.purchaseOrder', 'creator', 'suppliers', 'statusHistory.user'])->loadCount(['suppliers', 'quotations']);
    }
}
