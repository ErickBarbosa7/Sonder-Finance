<?php

// Spec 012 · Cotización capturada por compras

use App\Domain\Companies\Models\Company;
use App\Domain\Sourcing\Models\Rfq;
use App\Domain\Suppliers\Models\Supplier;
use App\Domain\Suppliers\Notifications\SupplierOnboarded;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Notification::fake();
    Storage::fake('local');
    $this->company = Company::factory()->create(['name' => 'Hotel']);
    $this->admin = User::factory()->memberOf($this->company, ['admin'])->create();
    $this->buyer = User::factory()->memberOf($this->company, ['buyer'])->create(['name' => 'Laura']);
    $this->portal = Supplier::factory()->withUser(['email_verified_at' => now()])->create(['name' => 'Blancos']);
    $this->company->suppliers()->attach($this->portal->id, ['status' => 'active']);

    // CA-1: proveedor sin acceso a Sonder.
    $this->offline = Supplier::find(actingInCompany($this->buyer, $this->company)->postJson('/api/v1/suppliers', [
        'no_access' => true, 'name' => 'Mercería Doña Lupe', 'legal_name' => 'Guadalupe Ramos', 'rfc' => 'RAGU800101AB1', 'categories' => ['services'],
    ])->assertCreated()->json('data.id'));

    $pr = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-requests', [
        'title' => 'Toallas', 'priority' => 'normal', 'needed_by' => now()->addDays(9)->toDateString(),
        'items' => [['description' => 'Toalla', 'quantity' => 10, 'unit' => 'pieza', 'estimated_unit_price' => 100]],
    ])->json('data');
    actingInCompany($this->admin, $this->company)->postJson("/api/v1/purchase-requests/{$pr['id']}/approve")->assertOk();
    $this->itemId = $pr['items'][0]['id'];
    $this->rfq = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/rfqs', [
        'purchase_request_id' => $pr['id'], 'due_at' => now()->addDays(2)->toDateTimeString(),
        'supplier_ids' => [$this->portal->id, $this->offline->id],
    ])->assertCreated()->json('data.id');
});

function captureFor(Supplier $s, array $extra = [], ?User $as = null): \Illuminate\Testing\TestResponse
{
    $t = test();

    return actingInCompany($as ?? $t->buyer, $t->company)->post("/api/v1/rfqs/{$t->rfq}/suppliers/{$s->id}/quotation", [
        'source' => 'phone', 'tax_rate' => 16, 'delivery_days' => 4, 'payment_terms' => 'Contado', 'valid_until' => now()->addDays(10)->toDateString(),
        'items' => [['purchase_request_item_id' => $t->itemId, 'unit_price' => 90]], ...$extra,
    ], ['Accept' => 'application/json']);
}

it('creates suppliers without portal access: no account, no email, hidden from directory (CA-1, RN-2)', function () {
    expect($this->offline->has_portal)->toBeFalse()->and($this->offline->users)->toHaveCount(0);
    Notification::assertSentTimes(SupplierOnboarded::class, 0);

    $other = Company::factory()->create();
    actingInCompany(User::factory()->memberOf($other, ['buyer'])->create(), $other)
        ->getJson('/api/v1/supplier-directory?search=Lupe')->assertJsonCount(0, 'data');
});

it('captures a quotation with source and attachment that competes normally (CA-2, CA-3, CA-4, CA-8)', function () {
    captureFor($this->offline, ['file' => UploadedFile::fake()->create('cotizacion.pdf', 200, 'application/pdf')])
        ->assertCreated()->assertJsonPath('data.total', '1044.00');

    $cmp = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/rfqs/{$this->rfq}/comparison")->assertOk();
    $q = collect($cmp->json('data.quotations'))->firstWhere('supplier.name', 'Mercería Doña Lupe');
    expect($q['status'])->toBe('submitted')
        ->and($q['badges'])->toContain('best_price')
        ->and($q['captured'])->toMatchArray(['by' => 'Laura', 'source' => 'phone', 'source_label' => 'Teléfono', 'attachment' => ['name' => 'cotizacion.pdf']]);

    actingInCompany($this->buyer, $this->company)->get("/api/v1/rfqs/{$this->rfq}/quotations/{$q['quotation_id']}/attachment")->assertOk();
    $timeline = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/rfqs/{$this->rfq}")->json('data.timeline');
    expect(collect($timeline)->pluck('comment')->implode(' '))->toContain('Capturó la cotización de Mercería Doña Lupe · Teléfono.');
});

it('keeps one quotation per supplier and lets the supplier correct a captured one (CA-5, RN-1)', function () {
    captureFor($this->portal)->assertCreated();
    captureFor($this->portal)->assertStatus(409);

    Sanctum::actingAs($this->portal->users->first());
    $this->postJson("/api/v1/supplier/rfqs/{$this->rfq}/quotation", [
        'tax_rate' => 16, 'delivery_days' => 2, 'payment_terms' => 'Crédito 30 días', 'valid_until' => now()->addDays(10)->toDateString(),
        'items' => [['purchase_request_item_id' => $this->itemId, 'unit_price' => 85]],
    ])->assertCreated();

    $q = Rfq::find($this->rfq)->quotations()->where('supplier_id', $this->portal->id)->sole();
    expect($q->captured_by_id)->toBeNull()->and((float) $q->total)->toBe(986.0);

    Sanctum::actingAs($this->portal->users->first());
    $this->postJson("/api/v1/supplier/rfqs/{$this->rfq}/quotation", [
        'tax_rate' => 16, 'delivery_days' => 2, 'payment_terms' => 'X', 'valid_until' => now()->addDays(10)->toDateString(),
        'items' => [['purchase_request_item_id' => $this->itemId, 'unit_price' => 80]],
    ])->assertStatus(409);
});

it('allows capture after the deadline while the RFQ is open (CA-6)', function () {
    $this->travel(3)->days();
    captureFor($this->offline)->assertCreated();
    $timeline = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/rfqs/{$this->rfq}")->json('data.timeline');
    expect(collect($timeline)->pluck('comment')->implode(' '))->toContain('(después de la fecha límite)');
});

it('forbids requesters from capturing (CA-7)', function () {
    $requester = User::factory()->memberOf($this->company, ['requester'])->create();
    captureFor($this->offline, [], $requester)->assertForbidden();
});

it('sends a create-password-and-quote email to suppliers that have not activated yet (CA-9)', function () {
    $pending = Supplier::find(actingInCompany($this->buyer, $this->company)->postJson('/api/v1/suppliers', [
        'name' => 'Nuevo', 'legal_name' => 'Nuevo SA', 'rfc' => 'NUE150312AB1', 'contact_name' => 'Rita', 'email' => 'rita@nuevo.mx', 'categories' => ['services'],
    ])->json('data.id'));
    $pr = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-requests', [
        'title' => 'Jabón', 'priority' => 'normal', 'needed_by' => now()->addDays(9)->toDateString(),
        'items' => [['description' => 'Jabón', 'quantity' => 5, 'unit' => 'caja']],
    ])->json('data.id');
    actingInCompany($this->admin, $this->company)->postJson("/api/v1/purchase-requests/{$pr}/approve")->assertOk();
    $rfq = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/rfqs', [
        'purchase_request_id' => $pr, 'due_at' => now()->addDays(2)->toDateTimeString(), 'supplier_ids' => [$pending->id],
    ])->json('data.id');

    $contact = $pending->users->first();
    Notification::assertSentTo($contact, SupplierOnboarded::class, function (SupplierOnboarded $n) use ($contact, $rfq) {
        $mail = $n->toMail($contact);

        return $n->rfq !== null && $mail->actionText === 'Crear mi contraseña y cotizar'
            && str_contains($mail->actionUrl, 'volver='.urlencode("/rfqs/{$rfq}"));
    });
});
