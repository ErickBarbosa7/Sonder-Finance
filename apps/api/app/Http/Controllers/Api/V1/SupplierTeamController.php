<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Suppliers\Actions\ManageSupplierMember;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Rules\MexicanPhone;
use App\Rules\PersonName;
use App\Support\Tenancy\CurrentSupplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Spec 023: equipo del proveedor. Sin roles: cualquier persona activa puede gestionarlo. */
class SupplierTeamController extends Controller
{
    public function __construct(private CurrentSupplier $current) {}

    /** CA-1. */
    public function index(Request $request): JsonResponse
    {
        $members = $this->current->require()->users()->orderBy('users.name')->get();

        return response()->json(['data' => $members->map(fn (User $u) => $this->present($u, $request->user()))->values()]);
    }

    /** CA-1: invitar por correo. */
    public function store(Request $request, ManageSupplierMember $team): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120', new PersonName],
            'email' => ['required', 'email', 'max:160'],
            'phone' => ['nullable', 'string', new MexicanPhone],
        ], ['name.required' => 'Escribe el nombre de la persona.', 'email.required' => 'Escribe su correo.', 'email.email' => 'Escribe un correo válido.']);
        /** @var array{name: string, email: string, phone?: string|null} $data */
        $user = $team->invite($this->current->require(), $request->user(), $data);

        return response()->json(['data' => $this->present($this->find($user->id), $request->user()), 'message' => "Enviamos la invitación a {$user->email}."], 201);
    }

    /** CA-3: activar o desactivar, y editar nombre y teléfono. */
    public function update(Request $request, int $user, ManageSupplierMember $team): JsonResponse
    {
        $member = $this->find($user);
        $data = $request->validate([
            'is_active' => ['sometimes', 'boolean'],
            'name' => ['sometimes', 'string', 'max:120', new PersonName],
            'phone' => ['sometimes', 'nullable', 'string', new MexicanPhone],
        ]);
        if (array_key_exists('is_active', $data)) {
            $team->setActive($this->current->require(), $member, (bool) $data['is_active']);
        }
        $member->fill(array_intersect_key($data, array_flip(['name', 'phone'])))->save();

        return response()->json(['data' => $this->present($this->find($user), $request->user())]);
    }

    public function resend(Request $request, int $user, ManageSupplierMember $team): JsonResponse
    {
        $member = $this->find($user);
        $team->resend($this->current->require(), $request->user(), $member);

        return response()->json(['message' => "Reenviamos la invitación a {$member->email}."]);
    }

    private function find(int $id): User
    {
        return $this->current->require()->users()->where('users.id', $id)->firstOrFail();
    }

    /** @return array<string, mixed> */
    private function present(User $u, ?User $me): array
    {
        return [
            'id' => $u->id, 'name' => $u->name, 'email' => $u->email, 'phone' => $u->phone,
            'is_active' => (bool) $u->pivot->is_active,
            'pending' => $u->email_verified_at === null,
            'is_me' => $me?->id === $u->id,
        ];
    }
}
