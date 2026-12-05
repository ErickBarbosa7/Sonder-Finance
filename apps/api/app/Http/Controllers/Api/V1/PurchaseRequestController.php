<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Requests\Actions\CreatePurchaseRequest;
use App\Domain\Requests\Enums\RequestStatus;
use App\Domain\Requests\Models\PurchaseRequest;
use App\Http\Controllers\Concerns\SortsAndFiltersLists;
use App\Http\Controllers\Controller;
use App\Http\Requests\Requests\StorePurchaseRequestRequest;
use App\Http\Resources\PurchaseRequestResource;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class PurchaseRequestController extends Controller
{
    use SortsAndFiltersLists;

    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'status' => ['nullable', Rule::enum(RequestStatus::class)],
            'mine' => ['nullable', 'boolean'],
            'search' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'between:1,100'],
            ...$this->listRules(),
        ]);
        /** @var User $user */
        $user = $request->user();

        $requests = $this->applyListFilters(PurchaseRequest::query()
            ->visibleTo($user)
            ->with(['requester', 'department', 'company'])
            ->withCount('items')
            ->when($request->boolean('mine'), fn ($q) => $q->where('requester_id', $user->id))
            ->when($request->input('status'), fn ($q, $s) => $q->where('status', $s))
            ->when($request->input('search'), fn ($q, $s) => $q->where(fn ($w) => $w
                ->where('folio', 'ilike', "%{$s}%")->orWhere('title', 'ilike', "%{$s}%"))),
                $request, DB::raw('title COLLATE "es-x-icu"'), 'total_estimated')
            ->paginate($request->integer('per_page', 20));

        return PurchaseRequestResource::collection($requests);
    }

    public function store(StorePurchaseRequestRequest $request, CreatePurchaseRequest $create): JsonResponse
    {
        /** @var array{title: string, justification?: string|null, priority: string, needed_by: string, items: list<array{description: string, quantity: numeric, unit: string, estimated_unit_price?: numeric|null}>} $data */
        $data = $request->validated();
        $pr = $create->handle($request->user(), $data);

        return (new PurchaseRequestResource($this->loadDetail($pr)))->response()->setStatusCode(201);
    }

    public function show(PurchaseRequest $purchaseRequest): PurchaseRequestResource
    {
        Gate::authorize('view', $purchaseRequest);

        return new PurchaseRequestResource($this->loadDetail($purchaseRequest));
    }

    public function approve(Request $request, PurchaseRequest $purchaseRequest): PurchaseRequestResource
    {
        Gate::authorize('decide', $purchaseRequest);
        $data = $request->validate(['comment' => ['nullable', 'string', 'max:1000']]);

        $comment = $this->ownDecisionNote($request, $purchaseRequest, 'Aprobada', $data['comment'] ?? null);
        DB::transaction(fn () => $purchaseRequest->transitionTo(RequestStatus::Approved, $request->user(), $comment));
        $this->notifyRequester($purchaseRequest, 'request_approved', "Tu solicitud {$purchaseRequest->folio} fue aprobada", $data['comment'] ?? null);

        return new PurchaseRequestResource($this->loadDetail($purchaseRequest));
    }

    public function reject(Request $request, PurchaseRequest $purchaseRequest): PurchaseRequestResource
    {
        Gate::authorize('decide', $purchaseRequest);
        $data = $request->validate(['comment' => ['required', 'string', 'min:3', 'max:1000']], [
            'comment.required' => 'Escribe el motivo del rechazo.',
        ]);

        $comment = $this->ownDecisionNote($request, $purchaseRequest, 'Rechazada', $data['comment']);
        DB::transaction(fn () => $purchaseRequest->transitionTo(RequestStatus::Rejected, $request->user(), $comment));
        $this->notifyRequester($purchaseRequest, 'request_rejected', "Tu solicitud {$purchaseRequest->folio} fue rechazada", $data['comment']);

        return new PurchaseRequestResource($this->loadDetail($purchaseRequest));
    }

    public function cancel(Request $request, PurchaseRequest $purchaseRequest): PurchaseRequestResource
    {
        Gate::authorize('cancel', $purchaseRequest);
        $data = $request->validate(['comment' => ['nullable', 'string', 'max:1000']]);

        DB::transaction(fn () => $purchaseRequest->transitionTo(RequestStatus::Cancelled, $request->user(), $data['comment'] ?? null));

        return new PurchaseRequestResource($this->loadDetail($purchaseRequest));
    }

    /** 015 · CA-5: deja claro en el historial cuando el único admin decide lo que él pidió o capturó. */
    private function ownDecisionNote(Request $request, PurchaseRequest $pr, string $verb, ?string $comment): ?string
    {
        if (! Gate::forUser($request->user())->check('decidesOwn', $pr)) {
            return $comment;
        }
        $note = "{$verb} por el mismo admin que la capturó (único administrador).";

        return $comment ? "{$note} {$comment}" : $note;
    }

    private function notifyRequester(PurchaseRequest $pr, string $kind, string $title, ?string $comment): void
    {
        $pr->requester()->firstOrFail()->notify(new AppNotification(
            $kind, $title, array_values(array_filter([$pr->title, $comment ? "“{$comment}”" : null])),
            AppNotification::BUSINESS, "/solicitudes/{$pr->id}", $pr->company_id,
        ));
    }

    private function loadDetail(PurchaseRequest $pr): PurchaseRequest
    {
        return $pr->load(['items', 'requester', 'createdBy', 'department', 'statusHistory.user', 'purchaseOrder']);
    }
}
