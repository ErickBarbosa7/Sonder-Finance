<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use App\Support\Notifications\NotificationGroup;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Validation\Rule;

/**
 * Notificaciones in-app (spec 007). La misma clase atiende Business y Suppliers:
 * el prefijo /supplier define la app y en Business se filtra por la empresa activa (CA-4).
 */
class NotificationController extends Controller
{
    public function __construct(private CurrentCompany $current) {}

    /** Spec 048: filtros `group` y `status`, paginación `page` / `per_page`. Spec 039: ETag. */
    public function index(Request $request): JsonResponse
    {
        $params = $request->validate([
            'group' => ['nullable', Rule::enum(NotificationGroup::class)],
            'status' => ['nullable', Rule::in(['unread', 'read'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:'.config('sonder.notifications.max_page_size')],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        // Spec 039 · CA-7: una consulta de conteo decide si hubo cambios; si no, 304 sin leer la lista.
        $sig = $this->scope($request)->reorder()->toBase()
            ->selectRaw('count(*) as total, max(updated_at) as last, sum(case when read_at is null then 1 else 0 end) as unread')
            ->first();
        $etag = '"'.sha1("{$sig?->total}|{$sig?->last}|{$sig?->unread}|".http_build_query($params)).'"';
        if (in_array($etag, $request->getETags(), true)) {
            return response()->json(null, 304)->setEtag(trim($etag, '"'))->setPrivate();
        }

        $page = $this->scope($request)
            ->when($params['group'] ?? null, fn ($q, $g) => $this->inGroup($q, NotificationGroup::from($g)))
            ->when($params['status'] ?? null, fn ($q, $st) => $st === 'unread' ? $q->whereNull('read_at') : $q->whereNotNull('read_at'))
            ->orderByRaw('read_at is not null')->latest()->latest('id')
            ->paginate((int) ($params['per_page'] ?? config('sonder.notifications.page_size')));

        $items = $page->getCollection()->map(function (DatabaseNotification $n) {
            $kind = (string) ($n->data['kind'] ?? $n->type);

            return [
                'id' => $n->id,
                'kind' => $kind,
                'group' => NotificationGroup::forKind($kind)->value,
                'title' => $n->data['title'] ?? '',
                'body' => $n->data['body'] ?? '',
                'path' => $n->data['path'] ?? null,
                'read' => $n->read_at !== null,
                'at' => $n->created_at?->toIso8601String(),
            ];
        });

        return response()->json([
            'data' => $items,
            'meta' => [
                'unread' => (int) $sig?->unread,
                'unread_action' => $this->unreadAction($request),
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
        ])->setEtag(trim($etag, '"'))->setPrivate();
    }

    public function read(Request $request, string $id): JsonResponse
    {
        $this->scope($request)->whereKey($id)->firstOrFail()->markAsRead();

        return response()->json(['meta' => $this->unreadMeta($request)]);
    }

    public function readAll(Request $request): JsonResponse
    {
        $this->scope($request)->whereNull('read_at')->update(['read_at' => now()]);

        return response()->json(['meta' => ['unread' => 0, 'unread_action' => 0]]);
    }

    /** Spec 048 · CA-5: al abrir un recurso se marcan leídas las notificaciones que apuntan a él. */
    public function readByPath(Request $request): JsonResponse
    {
        $path = $request->validate(['path' => ['required', 'string', 'max:255']])['path'];
        $this->scope($request)->whereNull('read_at')
            ->where(fn ($q) => $q->where('data->path', $path)->orWhere('data->path', 'like', $path.'?%'))
            ->update(['read_at' => now()]);

        return response()->json(['meta' => $this->unreadMeta($request)]);
    }

    /** @return array{unread: int, unread_action: int} */
    private function unreadMeta(Request $request): array
    {
        return ['unread' => $this->scope($request)->whereNull('read_at')->count(), 'unread_action' => $this->unreadAction($request)];
    }

    private function unreadAction(Request $request): int
    {
        return $this->inGroup($this->scope($request)->whereNull('read_at'), NotificationGroup::Action)->count();
    }

    /**
     * @template TQuery of MorphMany<DatabaseNotification, User>|Builder<DatabaseNotification>
     *
     * @param  TQuery  $query
     * @return TQuery
     */
    private function inGroup(MorphMany|Builder $query, NotificationGroup $group): MorphMany|Builder
    {
        return $group === NotificationGroup::Action
            ? $query->whereIn('data->kind', NotificationGroup::actionKinds())
            : $query->whereNotIn('data->kind', NotificationGroup::actionKinds());
    }

    /** @return MorphMany<DatabaseNotification, User> */
    private function scope(Request $request): MorphMany
    {
        /** @var User $user */
        $user = $request->user();
        $app = $request->is('api/v1/supplier/*') ? AppNotification::SUPPLIERS : AppNotification::BUSINESS;

        return $user->notifications()
            ->where('data->app', $app)
            ->when($app === AppNotification::BUSINESS, fn ($q) => $q->where('data->company_id', $this->current->id()));
    }
}
