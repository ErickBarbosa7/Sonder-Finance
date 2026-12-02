<?php

// Spec 023 · Equipo del proveedor

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Models\Supplier;
use App\Domain\Suppliers\Notifications\SupplierMemberInvited;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Notification::fake();
    $this->supplier = Supplier::factory()->withUser(['name' => 'Marta Gil', 'email' => 'marta@blancos.mx', 'email_verified_at' => now()])->create(['name' => 'Blancos del Centro']);
    $this->marta = $this->supplier->users->first();
    $this->other = Supplier::factory()->withUser(['name' => 'Persona ajena', 'email_verified_at' => now()])->create(['name' => 'Otro proveedor']);
    $this->hotel = Company::factory()->create(['name' => 'Hotel']);
    $this->buyer = User::factory()->memberOf($this->hotel, ['buyer'])->create();
    $this->admin = User::factory()->memberOf($this->hotel, ['admin'])->create();
    $this->hotel->suppliers()->attach([$this->supplier->id => ['status' => 'active'], $this->other->id => ['status' => 'active']]);
});

function asMarta(?User $u = null)
{
    Sanctum::actingAs($u ?? test()->marta);

    return test();
}

function invite(array $over = [])
{
    return asMarta()->postJson('/api/v1/supplier/team', ['name' => 'Luis Mora', 'email' => 'luis@blancos.mx', ...$over]);
}

it('lists the people of the account (CA-1)', function () {
    asMarta()->getJson('/api/v1/supplier/team')->assertOk()->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.name', 'Marta Gil')->assertJsonPath('data.0.is_me', true)->assertJsonPath('data.0.is_active', true)->assertJsonPath('data.0.pending', false);
});

it('invites a person by email and sends the link to create a password (CA-1)', function () {
    invite(['phone' => '4731234567'])->assertCreated()->assertJsonPath('data.pending', true)->assertJsonPath('data.is_active', true);

    $luis = User::firstWhere('email', 'luis@blancos.mx');
    expect($luis->type->value)->toBe('supplier')->and($this->supplier->users()->where('users.id', $luis->id)->exists())->toBeTrue();
    Notification::assertSentTo($luis, SupplierMemberInvited::class, function ($n) use ($luis) {
        $mail = $n->toMail($luis);

        return str_contains($mail->actionUrl, '/restablecer?') && str_contains($mail->actionUrl, 'invite=1') && str_contains($mail->subject, 'Blancos del Centro');
    });
});

it('lets the invited person create a password and enter the same account (CA-1, CA-2)', function () {
    invite()->assertCreated();
    $luis = User::firstWhere('email', 'luis@blancos.mx');
    $token = Password::broker()->createToken($luis);
    $this->postJson('/api/v1/auth/reset-password', ['token' => $token, 'email' => 'luis@blancos.mx', 'password' => 'secreto123', 'password_confirmation' => 'secreto123'])->assertOk();

    $login = $this->postJson('/api/v1/auth/login', ['email' => 'luis@blancos.mx', 'password' => 'secreto123', 'client' => 'suppliers'])->assertOk();
    expect($login->json('user.supplier.name'))->toBe('Blancos del Centro');
});

it('rejects an email that already has an account or is already on the team (CA-1)', function () {
    invite(['email' => 'marta@blancos.mx'])->assertUnprocessable()->assertJsonValidationErrors('email');
    invite(['email' => $this->buyer->email])->assertUnprocessable()->assertJsonValidationErrors('email');
    invite(['email' => 'no-es-correo'])->assertUnprocessable()->assertJsonValidationErrors('email');
    expect(User::where('email', $this->buyer->email)->count())->toBe(1);
});

it('resends the invitation only while the person has not created a password (CA-1)', function () {
    $id = invite()->json('data.id');
    asMarta()->postJson("/api/v1/supplier/team/{$id}/resend")->assertOk();
    Notification::assertSentToTimes(User::find($id), SupplierMemberInvited::class, 2);
    asMarta()->postJson("/api/v1/supplier/team/{$this->marta->id}/resend")->assertStatus(409);
});

it('shows every person the same requests, quotations and orders, and who sent each quotation (CA-2)', function () {
    $id = invite()->json('data.id');
    User::find($id)->forceFill(['email_verified_at' => now()])->save();
    $luis = User::find($id);

    $pr = actingInCompany($this->buyer, $this->hotel)->postJson('/api/v1/purchase-requests', [
        'title' => 'Toallas', 'priority' => 'normal', 'needed_by' => now()->addDays(9)->toDateString(),
        'items' => [['description' => 'Toalla', 'quantity' => 10, 'unit' => 'pieza', 'estimated_unit_price' => 100]],
    ])->json('data');
    actingInCompany($this->admin, $this->hotel)->postJson("/api/v1/purchase-requests/{$pr['id']}/approve")->assertOk();
    $rfq = actingInCompany($this->buyer, $this->hotel)->postJson('/api/v1/rfqs', [
        'purchase_request_id' => $pr['id'], 'due_at' => now()->addDays(3)->toDateTimeString(), 'supplier_ids' => [$this->supplier->id],
    ])->json('data.id');

    asMarta($luis)->getJson('/api/v1/supplier/rfqs')->assertOk()->assertJsonCount(1, 'data');
    asMarta($luis)->postJson("/api/v1/supplier/rfqs/{$rfq}/quotation", [
        'tax_rate' => 16, 'delivery_days' => 3, 'payment_terms' => 'Contado', 'valid_until' => now()->addDays(10)->toDateString(),
        'items' => [['purchase_request_item_id' => $pr['items'][0]['id'], 'unit_price' => 90]],
    ])->assertCreated();

    asMarta($this->marta)->getJson("/api/v1/supplier/rfqs/{$rfq}")->assertOk()->assertJsonPath('data.quotation.by', 'Luis Mora');
    asMarta($this->marta)->getJson('/api/v1/supplier/rfqs')->assertJsonPath('data.0.quotation.status', 'submitted');
});

it('never shows a team or its requests to another supplier (CA-2)', function () {
    $id = invite()->json('data.id');
    $names = collect(asMarta($this->other->users->first())->getJson('/api/v1/supplier/team')->json('data'))->pluck('name')->all();
    expect($names)->toBe(['Persona ajena']);
    asMarta($this->other->users->first())->patchJson("/api/v1/supplier/team/{$id}", ['is_active' => false])->assertNotFound();
    asMarta($this->other->users->first())->postJson("/api/v1/supplier/team/{$id}/resend")->assertNotFound();
});

it('deactivates a person: they lose access right away and their history is kept (CA-3)', function () {
    $id = invite()->json('data.id');
    $luis = User::find($id);
    $luis->forceFill(['password' => 'secreto123', 'email_verified_at' => now()])->save();
    $token = $luis->createToken('t')->plainTextToken;

    asMarta()->patchJson("/api/v1/supplier/team/{$id}", ['is_active' => false])->assertOk()->assertJsonPath('data.is_active', false);

    expect($luis->tokens()->count())->toBe(0);
    $this->flushHeaders();
    app('auth')->forgetGuards(); // Sanctum::actingAs deja al usuario fijo; aquí se prueba el token real
    $this->postJson('/api/v1/auth/login', ['email' => 'luis@blancos.mx', 'password' => 'secreto123', 'client' => 'suppliers'])
        ->assertForbidden()->assertJsonPath('message', 'Tu acceso a esta cuenta fue desactivado. Pide a tu equipo que lo active.');
    $this->withToken($token)->getJson('/api/v1/supplier/team')->assertStatus(401);
    expect(User::find($id))->not->toBeNull();

    asMarta()->patchJson("/api/v1/supplier/team/{$id}", ['is_active' => true])->assertOk()->assertJsonPath('data.is_active', true);
    $this->postJson('/api/v1/auth/login', ['email' => 'luis@blancos.mx', 'password' => 'secreto123', 'client' => 'suppliers'])->assertOk();
});

it('always keeps at least one active person (CA-3)', function () {
    asMarta()->patchJson("/api/v1/supplier/team/{$this->marta->id}", ['is_active' => false])->assertUnprocessable()->assertJsonValidationErrors('is_active');
    $id = invite()->json('data.id');
    asMarta()->patchJson("/api/v1/supplier/team/{$id}", ['is_active' => false])->assertOk();
    asMarta()->patchJson("/api/v1/supplier/team/{$this->marta->id}", ['is_active' => false])->assertUnprocessable();
    asMarta()->patchJson("/api/v1/supplier/team/{$id}", ['is_active' => true])->assertOk();
    asMarta()->patchJson("/api/v1/supplier/team/{$this->marta->id}", ['is_active' => false])->assertOk();
});

it('sends notifications to every active person and skips deactivated ones (CA-4)', function () {
    $id = invite()->json('data.id');
    $luis = User::find($id);
    $other = invite(['name' => 'Ana Ríos', 'email' => 'ana@blancos.mx'])->json('data.id');
    asMarta()->patchJson("/api/v1/supplier/team/{$other}", ['is_active' => false])->assertOk();

    $pr = actingInCompany($this->buyer, $this->hotel)->postJson('/api/v1/purchase-requests', [
        'title' => 'Sábanas', 'priority' => 'normal', 'needed_by' => now()->addDays(9)->toDateString(),
        'items' => [['description' => 'Sábana', 'quantity' => 5, 'unit' => 'pieza', 'estimated_unit_price' => 100]],
    ])->json('data');
    actingInCompany($this->admin, $this->hotel)->postJson("/api/v1/purchase-requests/{$pr['id']}/approve")->assertOk();
    $luis->forceFill(['email_verified_at' => now()])->save();
    actingInCompany($this->buyer, $this->hotel)->postJson('/api/v1/rfqs', [
        'purchase_request_id' => $pr['id'], 'due_at' => now()->addDays(3)->toDateTimeString(), 'supplier_ids' => [$this->supplier->id],
    ])->assertCreated();

    $got = fn (User $u) => Notification::sent($u, AppNotification::class)->filter(fn ($n) => $n->kind === 'rfq_received')->count();
    expect($got($this->marta))->toBe(1)->and($got($luis))->toBe(1)->and($got(User::find($other)))->toBe(0);
});
