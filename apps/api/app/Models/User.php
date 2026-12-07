<?php

namespace App\Models;

use App\Domain\Auth\Enums\UserType;
use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Models\Membership;
use App\Domain\Suppliers\Models\Supplier;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property UserType $type
 * @property string|null $phone
 * @property bool $must_change_password
 * @property \Illuminate\Support\Carbon|null $email_verified_at
 */
#[Fillable(['name', 'email', 'password', 'type', 'phone'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, HasRoles, Notifiable;

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'must_change_password' => 'boolean',
            'preferences' => 'array',
            'type' => UserType::class,
        ];
    }

    /** @return BelongsToMany<Company, $this, Membership, 'membership'> */
    public function companies(): BelongsToMany
    {
        return $this->belongsToMany(Company::class)
            ->using(Membership::class)
            ->as('membership')
            ->withPivot(['id', 'department_id', 'is_active'])
            ->withTimestamps();
    }

    /** @return BelongsToMany<Supplier, $this> */
    public function suppliers(): BelongsToMany
    {
        return $this->belongsToMany(Supplier::class)->withPivot('is_active')->withTimestamps();
    }

    public function supplier(): ?Supplier
    {
        return $this->suppliers()->first();
    }

    /** Spec 023: false si el proveedor desactivó a esta persona. Sin proveedor devuelve true (no aplica). */
    public function isActiveInSupplier(): bool
    {
        $row = $this->suppliers()->first();

        return $row === null || (bool) $row->pivot->is_active;
    }

    /** @return Collection<int, Company> */
    public function activeCompanies(): Collection
    {
        return $this->companies()->wherePivot('is_active', true)->get();
    }

    /**
     * Roles del usuario dentro de una empresa concreta.
     *
     * @return list<string>
     */
    public function rolesIn(Company $company): array
    {
        $previous = getPermissionsTeamId();
        setPermissionsTeamId($company->id);
        $this->unsetRelation('roles');
        $roles = $this->roles()->pluck('name')->values()->all();
        setPermissionsTeamId($previous);
        $this->unsetRelation('roles');

        return $roles;
    }
}
