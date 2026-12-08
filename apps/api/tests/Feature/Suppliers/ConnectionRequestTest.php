<?php

// Spec 028 · El proveedor descubre empresas y pide conexión

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Models\CompanySupplier;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Notification::fake();
    $this->hotel = Company::factory()->create([
        'name' => 'Hotel Bajío', 'city' => 'León', 'rfc' => 'HBA010101AAA', 'directory_visible' => true,
        'directory_description' => 'Compramos blancos y limpieza.', 'directory_categories' => ['cleaning'],
    ]);
    $this->hidden = Company::factory()->create(['name' => 'Empresa Oculta', 'directory_visible' => false]);
    $this->admin = User::factory()->memberOf($this->hotel, ['admin'])->create();
    $this->buyer = User::factory()->memberOf($this->hotel, ['buyer'])->create();
    $this->requester = User::factory()->memberOf($this->hotel, ['requester'])->create();
    $this->supplier = Supplier::factory()->withUser(['email_verified_at' => now()])->create(['name' => 'Blancos del Centro']);
});

function asSupplier(?Supplier $s = null)
{
    Sanctum::actingAs(($s ?? test()->supplier)->users->first());

    return test();
}

it('lists only visible companies with public data (CA-1, CA-2, RN-5)', function () {
    $json = asSupplier()->getJson('/api/v1/supplier/company-directory')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Hotel Bajío')
        ->assertJsonPath('data.0.categories.0.label', 'Limpieza')->assertJsonPath('data.0.link_status', null)->getContent();
    expect($json)->not->toContain('HBA010101AAA')->not->toContain('Empresa Oculta');
});

it('searches by name, city and category (CA-2)', function () {
    asSupplier()->getJson('/api/v1/supplier/company-directory?search=Le%C3%B3n')->assertJsonCount(1, 'data');
    asSupplier()->getJson('/api/v1/supplier/company-directory?search=zzz')->assertJsonCount(0, 'data');
    asSupplier()->getJson('/api/v1/supplier/company-directory?category=cleaning')->assertJsonCount(1, 'data');
    asSupplier()->getJson('/api/v1/supplier/company-directory?category=food')->assertJsonCount(0, 'data');
});

it('sends a request, shows it as pending and notifies admins and buyers (CA-3)', function () {
    asSupplier()->postJson("/api/v1/supplier/companies/{$this->hotel->id}/request", ['message' => 'Surtimos blancos a hoteles de la zona.'])->assertCreated();

    asSupplier()->getJson('/api/v1/supplier/requests')->assertOk()->assertJsonPath('data.0.status', 'pending')
        ->assertJsonPath('data.0.company.name', 'Hotel Bajío')->assertJsonPath('data.0.message', 'Surtimos blancos a hoteles de la zona.');
    asSupplier()->getJson('/api/v1/supplier/company-directory')->assertJsonPath('data.0.link_status', 'requested');

    // El aviso abre la pestaña Solicitudes de Proveedores (`?vista=`, no `?tab=`).
    Notification::assertSentTo($this->admin, AppNotification::class, fn ($n) => $n->kind === 'connection_requested' && $n->path === '/proveedores?vista=solicitudes');
    Notification::assertSentTo($this->buyer, AppNotification::class, fn ($n) => $n->kind === 'connection_requested');
    Notification::assertNotSentTo($this->requester, AppNotification::class);
});

it('limits the message to 300 characters (CA-3)', function () {
    asSupplier()->postJson("/api/v1/supplier/companies/{$this->hotel->id}/request", ['message' => str_repeat('a', 301)])
        ->assertUnprocessable()->assertJsonValidationErrors('message');
});

it('does not reveal or accept requests to hidden companies (CA-1)', function () {
    asSupplier()->postJson("/api/v1/supplier/companies/{$this->hidden->id}/request", [])->assertNotFound();
});

it('allows only one open request per pair and blocks existing links (CA-7, RN-2)', function () {
    asSupplier()->postJson("/api/v1/supplier/companies/{$this->hotel->id}/request", [])->assertCreated();
    asSupplier()->postJson("/api/v1/supplier/companies/{$this->hotel->id}/request", [])->assertUnprocessable()->assertJsonValidationErrors('company');

    CompanySupplier::where('supplier_id', $this->supplier->id)->update(['status' => 'active']);
    asSupplier()->postJson("/api/v1/supplier/companies/{$this->hotel->id}/request", [])->assertUnprocessable();
});

it('points to the company invitation when the company already invited the supplier (CA-7)', function () {
    $this->hotel->suppliers()->attach($this->supplier->id, ['status' => 'invited', 'invited_at' => now()]);
    asSupplier()->postJson("/api/v1/supplier/companies/{$this->hotel->id}/request", [])
        ->assertUnprocessable()->assertJsonValidationErrors('company');
});

it('makes the supplier wait 30 days after a rejection, then lets them ask again (CA-6)', function () {
    asSupplier()->postJson("/api/v1/supplier/companies/{$this->hotel->id}/request", [])->assertCreated();
    CompanySupplier::where('supplier_id', $this->supplier->id)->update(['status' => 'rejected', 'responded_at' => now()->subDays(10)]);
    asSupplier()->postJson("/api/v1/supplier/companies/{$this->hotel->id}/request", [])->assertUnprocessable();

    CompanySupplier::where('supplier_id', $this->supplier->id)->update(['responded_at' => now()->subDays(31)]);
    asSupplier()->postJson("/api/v1/supplier/companies/{$this->hotel->id}/request", [])->assertCreated();
    expect(CompanySupplier::where('supplier_id', $this->supplier->id)->count())->toBe(1);
});

it('spec 075 · CA-1 the directory says from when the supplier can ask again', function () {
    asSupplier()->postJson("/api/v1/supplier/companies/{$this->hotel->id}/request", [])->assertCreated();
    asSupplier()->getJson('/api/v1/supplier/company-directory')->assertJsonPath('data.0.retry_at', null);

    CompanySupplier::where('supplier_id', $this->supplier->id)->update(['status' => 'removed', 'removed_at' => now()->subDays(5)]);
    asSupplier()->getJson('/api/v1/supplier/company-directory')->assertJsonPath('data.0.retry_at', now()->addDays(25)->toDateString());

    CompanySupplier::where('supplier_id', $this->supplier->id)->update(['removed_at' => now()->subDays(31)]);
    asSupplier()->getJson('/api/v1/supplier/company-directory')->assertJsonPath('data.0.retry_at', null);
});

it('caps pending requests at 10 per supplier (RN-3)', function () {
    foreach (range(1, 10) as $i) {
        $c = Company::factory()->create(['directory_visible' => true]);
        asSupplier()->postJson("/api/v1/supplier/companies/{$c->id}/request", [])->assertCreated();
    }
    asSupplier()->postJson("/api/v1/supplier/companies/{$this->hotel->id}/request", [])->assertUnprocessable()->assertJsonValidationErrors('company');
});

it('only lists a supplier its own sent requests (CA-8)', function () {
    $other = Supplier::factory()->withUser(['email_verified_at' => now()])->create(['name' => 'Otro proveedor']);
    asSupplier($other)->postJson("/api/v1/supplier/companies/{$this->hotel->id}/request", ['message' => 'secreto del otro'])->assertCreated();

    expect(asSupplier()->getJson('/api/v1/supplier/requests')->assertOk()->getContent())->not->toContain('secreto del otro')->not->toContain('Otro proveedor');
});
