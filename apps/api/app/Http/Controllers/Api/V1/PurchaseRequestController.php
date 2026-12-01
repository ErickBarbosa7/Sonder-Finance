<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Requests\Actions\CreatePurchaseRequest;
use App\Domain\Requests\Enums\RequestStatus;
use App\Domain\Requests\Models\PurchaseRequest;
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
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'status' => ['nullable', Rule::enum(RequestStatus::class)],
            'mine' => ['nullable', 'boolean'],
            'search' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'between:1,100'],
        ]);
        /** @var User $user */
        $user = $request->user();

        $requests = PurchaseRequest::query()
            ->visibleTo($user)
            ->with(['requester', 'department'])
            ->withCount('items')
            ->when($request->boolean('mine'), fn ($q) => $q->where('requester_id', $user->id))
            ->when($request->input('status'), fn ($q, $s) => $q->where('status', $s))
            ->when($request->input('search'), fn ($q, $s) => $q->where(fn ($w) => $w
                ->where('folio', 'ilike', "%{$s}%")->orWhere('title', 'ilike', "%{$s}%")))
            ->latest('id')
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

        DB::transaction(fn () => $purchaseRequest->transitionTo(RequestStatus::Approved, $request->user(), $data['comment'] ?? null));
        $this->notifyRequester($purchaseRequest, 'request_approved', "Tu solicitud {$purchaseRequest->folio} fue aprobada", $data['comment'] ?? null);

        return new PurchaseRequestResource($this->loadDetail($purchaseRequest));
    }

    public function reject(Request $request, PurchaseRequest $purchaseRequest): PurchaseRequestResource
    {
        Gate::authorize('decide', $purchaseRequest);
        $data = $request->validate(['comment' => ['required', 'string', 'min:3', 'max:1000']], [
            'comment.required' => 'Escribe el motivo del rechazo.',
        ]);

        DB::transaction(fn () => $purchaseRequest->transitionTo(RequestStatus::Rejected, $request->user(), $data['comment']));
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

    private function notifyRequester(PurchaseRequest $pr, string $kind, string $title, ?string $comment): void
    {
        $pr->requester()->firstOrFail()->notify(new AppNotification(
            $kind, $title, array_values(array_filter([$pr->title, $comment ? "“{$comment}”" : null])),
            AppNotification::BUSINESS, "/solicitudes/{$pr->id}", $pr->company_id,
        ));
    }

    private function loadDetail(PurchaseRequest $pr): PurchaseRequest
    {
        return $pr->load(['items', 'requester', 'department', 'statusHistory.user', 'purchaseOrder']);
    }
}
