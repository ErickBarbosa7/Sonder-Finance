<?php

namespace App\Domain\Companies\Models;

use App\Domain\Suppliers\Models\CompanySupplier;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use Database\Factories\CompanyFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'legal_name', 'rfc', 'address', 'city', 'phone', 'directory_visible', 'directory_description', 'directory_categories'])]
class Company extends Model
{
    /** @use HasFactory<CompanyFactory> */
    use HasFactory;

    protected static function newFactory(): CompanyFactory
    {
        return CompanyFactory::new();
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['directory_visible' => 'boolean', 'directory_categories' => 'array'];
    }

    /** @return BelongsToMany<User, $this, Membership> */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)
            ->using(Membership::class)
            ->withPivot(['id', 'department_id', 'is_active'])
            ->withTimestamps();
    }

    /** @return BelongsToMany<Supplier, $this, CompanySupplier, 'link'> */
    public function suppliers(): BelongsToMany
    {
        return $this->belongsToMany(Supplier::class)
            ->using(CompanySupplier::class)
            ->as('link')
            ->withPivot(['id', 'status', 'initiated_by', 'request_message', 'invited_by', 'invited_at', 'responded_at', 'removed_by', 'removed_at'])
            ->withTimestamps();
    }

    /** @return HasMany<Department, $this> */
    public function departments(): HasMany
    {
        return $this->hasMany(Department::class);
    }
}
