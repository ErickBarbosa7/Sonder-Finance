<?php

namespace App\Domain\Suppliers\Models;

use App\Domain\Companies\Models\Company;
use App\Models\User;
use Database\Factories\SupplierFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * @property int $id
 * @property string $name
 * @property string $legal_name
 * @property string $rfc
 * @property string|null $email
 * @property string|null $phone
 * @property string|null $address
 * @property string|null $city
 * @property list<string> $categories
 * @property string|null $description
 * @property int|null $onboarded_by_company_id
 * @property bool $has_portal
 */
class Supplier extends Model
{
    /** @use HasFactory<SupplierFactory> */
    use HasFactory;

    protected static function newFactory(): SupplierFactory
    {
        return SupplierFactory::new();
    }

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['categories' => 'array', 'has_portal' => 'boolean'];
    }

    /** Spec 010: onboarded by a company and its contact has not created a password yet. */
    public function pendingActivation(): bool
    {
        return $this->onboarded_by_company_id !== null
            && $this->has_portal !== false
            && ! $this->users()->whereNotNull('email_verified_at')->exists();
    }

    /** @return BelongsToMany<User, $this> */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)->withPivot('is_active')->withTimestamps();
    }

    /** Spec 023 · CA-4: personas que pueden entrar y recibir avisos. @return BelongsToMany<User, $this> */
    public function activeUsers(): BelongsToMany
    {
        return $this->users()->wherePivot('is_active', true);
    }

    /** @return BelongsToMany<Company, $this, CompanySupplier, 'link'> */
    public function companies(): BelongsToMany
    {
        return $this->belongsToMany(Company::class)
            ->using(CompanySupplier::class)
            ->as('link')
            ->withPivot(['id', 'status', 'invited_by', 'invited_at', 'responded_at'])
            ->withTimestamps();
    }
}
