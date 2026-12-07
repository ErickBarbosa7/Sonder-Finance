<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Companies\Actions\InviteUserToCompany;
use App\Domain\Companies\Actions\ManageCompanyMember;
use App\Domain\Companies\Enums\CompanyRole;
use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Models\Membership;
use App\Http\Controllers\Controller;
use App\Http\Requests\Companies\AssignPasswordRequest;
use App\Http\Requests\Companies\ChangeMemberEmailRequest;
use App\Http\Requests\Companies\CompanyUserRequest;
use App\Http\Resources\CompanyUserResource;
use App\Models\User;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CompanyUserController extends Controller
{
    public function __construct(private CurrentCompany $current) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        abort_unless($request->user()?->hasAnyRole(CompanyRole::managers()), 403);

        $users = $this->members()
            ->when($request->string('search')->toString(), fn ($q, $s) => $q->where(fn ($w) => $w
                ->where('users.name', 'ilike', "%{$s}%")->orWhere('users.email', 'ilike', "%{$s}%")))
            ->orderBy('users.name')
            ->get();
        $users->each(fn (User $u) => $u->getRelation('membership')->load('department'));

        return CompanyUserResource::collection($users);
    }

    /** Spec 015 · CA-2: personas activas para "¿Quién lo pidió?" (admin y buyer). */
    public function options(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasAnyRole(['admin', 'buyer']), 403);

        $users = $this->members()->wherePivot('is_active', true)->orderBy('users.name')->get()
            ->map(function (User $u) {
                $membership = $u->getRelation('membership')->load('department');

                return ['id' => $u->id, 'name' => $u->name, 'department' => $membership->department?->name];
            })->values();

        return response()->json(['data' => $users]);
    }

    public function store(CompanyUserRequest $request, InviteUserToCompany $invite, ManageCompanyMember $members): JsonResponse
    {
        /** @var array{name: string, email: string, phone?: string|null, department_id?: int|null, roles: list<string>, deliver_password?: bool} $data */
        $data = $request->validated();
        $user = $invite->handle($this->current->require(), $data);
        // Spec 053 · CA-11: cuenta activa con contraseña temporal, que se muestra una sola vez.
        $password = ! empty($data['deliver_password']) ? $members->assignPassword($request->user(), $user, null) : null;

        return (new CompanyUserResource($this->find($user->id)))->additional(['password' => $password])->response()->setStatusCode(201);
    }

    public function update(CompanyUserRequest $request, int $user): CompanyUserResource
    {
        $member = $this->find($user);
        $data = $request->validated();

        $this->guardLastAdmin($member, $data);

        DB::transaction(function () use ($member, $data) {
            $member->fill(array_intersect_key($data, array_flip(['name', 'phone'])))->save();
            $pivot = array_intersect_key($data, array_flip(['department_id', 'is_active']));
            if ($pivot !== []) {
                $member->getRelation('membership')->fill($pivot)->save();
            }
            if (isset($data['roles'])) {
                $member->syncRoles($data['roles']);
            }
        });

        return new CompanyUserResource($this->find($user));
    }

    /** Spec 047 · CA-2: el admin da acceso con una contraseña temporal. */
    public function assignPassword(AssignPasswordRequest $request, int $user, ManageCompanyMember $members): JsonResponse
    {
        /** @var User $admin */
        $admin = $request->user();
        $generated = $members->assignPassword($admin, $this->find($user), $request->validated('password'));

        return response()->json([
            'data' => new CompanyUserResource($this->find($user)),
            'password' => $generated, // solo si se generó; se muestra una vez
        ]);
    }

    /** Spec 047 · CA-7. */
    public function resend(Request $request, int $user, ManageCompanyMember $members): JsonResponse
    {
        abort_unless($request->user()?->hasAnyRole(CompanyRole::managers()), 403);
        $member = $this->find($user);
        abort_if($member->is($request->user()), 409, 'No puedes reenviarte tu propia invitación.');
        $members->resend($this->current->require(), $member);

        return response()->json(['message' => "Reenviamos la invitación a {$member->email}."]);
    }

    /** Spec 047 · CA-8. */
    public function changeEmail(ChangeMemberEmailRequest $request, int $user, ManageCompanyMember $members): CompanyUserResource
    {
        $members->changeEmail($this->find($user), $request->string('email')->lower()->toString());

        return new CompanyUserResource($this->find($user));
    }

    /**
     * CA-5 (009): la empresa nunca se queda sin un admin activo.
     *
     * @param  array<string, mixed>  $data
     */
    private function guardLastAdmin(User $member, array $data): void
    {
        $losesAdmin = (isset($data['roles']) && ! in_array(CompanyRole::Admin->value, $data['roles'], true))
            || (array_key_exists('is_active', $data) && ! $data['is_active']);
        if (! $losesAdmin || ! $member->hasRole(CompanyRole::Admin->value) || ! $member->getRelation('membership')->is_active) {
            return;
        }
        $others = $this->members()->wherePivot('is_active', true)->whereKeyNot($member->id)->get()
            ->filter(fn (User $u) => $u->hasRole(CompanyRole::Admin->value))->count();
        if ($others === 0) {
            throw ValidationException::withMessages(['roles' => 'La empresa necesita al menos un administrador.']);
        }
    }

    /** @return BelongsToMany<User, Company, Membership, 'membership'> */
    private function members(): BelongsToMany
    {
        return $this->current->require()->users()->as('membership');
    }

    private function find(int $id): User
    {
        /** @var User $user */
        $user = $this->members()->whereKey($id)->firstOrFail();
        $user->getRelation('membership')->load('department');

        return $user;
    }
}
