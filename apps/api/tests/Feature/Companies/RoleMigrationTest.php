<?php

use App\Domain\Companies\Models\Company;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;

it('moves legacy owner and approver roles to admin without losing access (CA-2 of 009)', function () {
    $company = Company::factory()->create();
    $owner = User::factory()->memberOf($company, ['admin'])->create();
    $approver = User::factory()->memberOf($company, ['buyer'])->create();

    setPermissionsTeamId(null);
    $legacyOwner = Role::findOrCreate('owner', 'web');
    $legacyApprover = Role::findOrCreate('approver', 'web');
    foreach ([[$owner, $legacyOwner], [$approver, $legacyApprover]] as [$user, $role]) {
        DB::table('model_has_roles')->insert([
            'role_id' => $role->id, 'model_type' => $user->getMorphClass(), 'model_id' => $user->id, 'company_id' => $company->id,
        ]);
    }

    (require database_path('migrations/2026_12_02_000100_simplify_company_roles.php'))->up();

    setPermissionsTeamId($company->id);
    expect($owner->fresh()->getRoleNames()->all())->toBe(['admin'])
        ->and($approver->fresh()->getRoleNames()->sort()->values()->all())->toBe(['admin', 'buyer'])
        ->and(Role::whereIn('name', ['owner', 'approver'])->exists())->toBeFalse();
});
