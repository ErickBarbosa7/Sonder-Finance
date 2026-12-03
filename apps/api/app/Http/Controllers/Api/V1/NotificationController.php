<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;

/**
 * Notificaciones in-app (spec 007). La misma clase atiende Business y Suppliers:
 * el prefijo /supplier define la app y en Business se filtra por la empresa activa (CA-4).
 */
class NotificationController extends Controller
{
    private const LIMIT = 30; // RN-4

    public function __construct(private CurrentCompany $current) {}

    public function index(Request $request): JsonResponse
    {
        // Spec 039 · CA-7: una consulta de conteo decide si hubo cambios; si no, 304 sin leer la lista.
        $sig = $this->scope($request)->reorder()->toBase()
            ->selectRaw('count(*) as total, max(updated_at) as last, sum(case when read_at is null then 1 else 0 end) as unread')
            ->first();
        $etag = '"'.sha1("{$sig?->total}|{$sig?->last}|{$sig?->unread}").'"';
        if (in_array($etag, $request->getETags(), true)) {
            return response()->json(null, 304)->setEtag(trim($etag, '"'))->setPrivate();
        }

        $items = $this->scope($request)
            ->orderByRaw('read_at is not null')->latest()->limit(self::LIMIT)->get()
            ->map(fn (DatabaseNotification $n) => [
                'id' => $n->id,
                'kind' => $n->data['kind'] ?? $n->type,
                'title' => $n->data['title'] ?? '',
                'body' => $n->data['body'] ?? '',
                'path' => $n->data['path'] ?? null,
                'read' => $n->read_at !== null,
                'at' => $n->created_at?->toIso8601String(),
            ]);

        return response()->json(['data' => $items, 'meta' => ['unread' => (int) $sig?->unread]])
            ->setEtag(trim($etag, '"'))->setPrivate();
    }

    public function read(Request $request, string $id): JsonResponse
    {
        $this->scope($request)->whereKey($id)->firstOrFail()->markAsRead();

        return response()->json(['meta' => ['unread' => $this->scope($request)->whereNull('read_at')->count()]]);
    }

    public function readAll(Request $request): JsonResponse
    {
        $this->scope($request)->whereNull('read_at')->update(['read_at' => now()]);

        return response()->json(['meta' => ['unread' => 0]]);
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
