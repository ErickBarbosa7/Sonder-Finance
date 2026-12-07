<?php

// Spec 053 · Acceso de proveedores sin depender del correo

use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Notifications\InvitedToCompany;
use App\Domain\Suppliers\Models\Supplier;
use App\Domain\Suppliers\Notifications\SupplierMemberInvited;
use App\Domain\Suppliers\Notifications\SupplierOnboarded;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Notification::fake();
    $this->company = Company::factory()->create(['name' => 'Hotel Sierra Azul']);
    $this->buyer = User::factory()->memberOf($this->company, ['buyer'])->create();
    $this->payload = [
        'name' => 'Limpieza Total', 'legal_name' => 'Limpieza Total S.A. de C.V.', 'rfc' => 'ltl150312ab1',
        'contact_name' => 'Rosa Gil', 'email' => 'rosa@limpieza.example.com', 'city' => 'León', 'categories' => ['office'],
    ];
});

function registerSupplier(array $over = [])
{
    return actingInCompany(test()->buyer, test()->company)->postJson('/api/v1/suppliers', [...test()->payload, ...$over]);
}

it('delivers a temporary password at registration without sending email (CA-11, CA-12)', function () {
    $res = registerSupplier(['deliver_password' => true])->assertCreated()->assertJsonStructure(['password']);

    $rosa = User::firstWhere('email', 'rosa@limpieza.example.com');
    expect(Hash::check($res->json('password'), $rosa->password))->toBeTrue()
        ->and($rosa->must_change_password)->toBeTrue()
        ->and($rosa->email_verified_at)->not->toBeNull();
    Notification::assertNothingSent();
});

it('keeps sending the email when the password is not delivered', function () {
    registerSupplier()->assertCreated()->assertJsonPath('password', null);
    Notification::assertSentTo(User::firstWhere('email', 'rosa@limpieza.example.com'), SupplierOnboarded::class);
});

it('assigns a password to the pending contact of a supplier the company registered (CA-1, CA-2, CA-5)', function () {
    registerSupplier()->assertCreated();
    $supplier = Supplier::firstWhere('rfc', 'LTL150312AB1');

    $res = actingInCompany($this->buyer, $this->company)->postJson("/api/v1/suppliers/{$supplier->id}/password")->assertOk()->assertJsonStructure(['password']);

    $rosa = $supplier->users()->first();
    expect(Hash::check($res->json('password'), $rosa->password))->toBeTrue()->and($rosa->must_change_password)->toBeTrue();
    // CA-7: ya activo, la empresa no puede restablecerlo
    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/suppliers/{$supplier->id}/password")->assertNotFound();
});

it('limits the company action to its own onboarded suppliers and to buyers or admins (CA-9)', function () {
    registerSupplier()->assertCreated();
    $supplier = Supplier::firstWhere('rfc', 'LTL150312AB1');
    $stranger = Company::factory()->create();
    $otherBuyer = User::factory()->memberOf($stranger, ['buyer'])->create();
    $requester = User::factory()->memberOf($this->company, ['requester'])->create();

    actingInCompany($otherBuyer, $stranger)->postJson("/api/v1/suppliers/{$supplier->id}/password")->assertNotFound();
    actingInCompany($requester, $this->company)->postJson("/api/v1/suppliers/{$supplier->id}/password")->assertForbidden();
});

it('has nothing to assign for a supplier without portal access (CA-8)', function () {
    registerSupplier(['no_access' => true, 'contact_name' => null, 'email' => null])->assertCreated();
    $supplier = Supplier::firstWhere('rfc', 'LTL150312AB1');

    actingInCompany($this->buyer, $this->company)->postJson("/api/v1/suppliers/{$supplier->id}/password")->assertNotFound();
});

it('lets a supplier team member assign and reset passwords inside the own team (CA-3, CA-13)', function () {
    $supplier = Supplier::factory()->withUser(['name' => 'Marta Gil', 'email_verified_at' => now()])->create();
    $marta = $supplier->users->first();
    $pending = User::factory()->create(['type' => 'supplier', 'email_verified_at' => null]);
    $supplier->users()->attach($pending->id, ['is_active' => true]);
    $other = Supplier::factory()->withUser(['email_verified_at' => now()])->create()->users->first();

    Sanctum::actingAs($marta);
    $res = test()->postJson("/api/v1/supplier/team/{$pending->id}/password")->assertOk()->assertJsonStructure(['password']);
    expect(Hash::check($res->json('password'), $pending->refresh()->password))->toBeTrue()->and($pending->must_change_password)->toBeTrue();

    test()->postJson("/api/v1/supplier/team/{$marta->id}/password")->assertForbidden(); // RN-8: a uno mismo
    test()->postJson("/api/v1/supplier/team/{$other->id}/password")->assertNotFound();    // otro equipo
});

it('delivers a password when adding a teammate (CA-11)', function () {
    $supplier = Supplier::factory()->withUser(['email_verified_at' => now()])->create();
    Sanctum::actingAs($supplier->users->first());

    $res = test()->postJson('/api/v1/supplier/team', ['name' => 'Luis Mora', 'email' => 'luis@blancos.example.com', 'deliver_password' => true])
        ->assertCreated()->assertJsonStructure(['password']);

    expect(Hash::check($res->json('password'), User::firstWhere('email', 'luis@blancos.example.com')->password))->toBeTrue();
    Notification::assertNothingSent();
});

it('blocks the supplier portal while the password is temporary (CA-4)', function () {
    $supplier = Supplier::factory()->withUser(['email_verified_at' => now(), 'must_change_password' => true])->create();
    Sanctum::actingAs($supplier->users->first());

    test()->getJson('/api/v1/supplier/dashboard')->assertForbidden();
});

it('delivers a password when inviting a company member and refuses it for an existing account (CA-11)', function () {
    $admin = User::factory()->memberOf($this->company, ['admin'])->create();

    $res = actingInCompany($admin, $this->company)->postJson('/api/v1/users', [
        'name' => 'Ana Ruiz', 'email' => 'ana@hotel.example.com', 'roles' => ['requester'], 'deliver_password' => true,
    ])->assertCreated()->assertJsonStructure(['password']);
    expect(Hash::check($res->json('password'), User::firstWhere('email', 'ana@hotel.example.com')->password))->toBeTrue();
    Notification::assertNotSentTo(User::firstWhere('email', 'ana@hotel.example.com'), InvitedToCompany::class);

    $other = Company::factory()->create();
    $existing = User::factory()->memberOf($other, ['admin'])->create();
    actingInCompany($admin, $this->company)->postJson('/api/v1/users', [
        'name' => 'X Y', 'email' => $existing->email, 'roles' => ['requester'], 'deliver_password' => true,
    ])->assertUnprocessable();
});
