<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Requests\Enums\RequestStatus;
use App\Domain\Sourcing\Actions\AwardRfq;
use App\Domain\Sourcing\Actions\BuildComparison;
use App\Domain\Sourcing\Actions\CreateRfq;
use App\Domain\Sourcing\Enums\RfqStatus;
use App\Domain\Sourcing\Models\Quotation;
use App\Domain\Sourcing\Models\Rfq;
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
    private function authorizeBuyer(Request $request): void
    {
        /** @var User $user */
        $user = $request->user();
        abort_unless($user->hasAnyRole(['owner', 'admin', 'buyer']), 403, 'Solo compradores y administradores gestionan cotizaciones.');
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $this->authorizeBuyer($request);
        $request->validate(['status' => ['nullable', Rule::enum(RfqStatus::class)]]);

        return RfqResource::collection(
            Rfq::with('purchaseRequest')->withCount(['suppliers', 'quotations'])
                ->when($request->input('status'), fn ($q, $s) => $q->where('status', $s))
                ->latest('id')->paginate(20),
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
