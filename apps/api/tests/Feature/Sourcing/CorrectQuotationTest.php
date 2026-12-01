<?php

// Spec 021 · Cotizar más fácil — CA-5 y CA-6

use App\Domain\Companies\Models\Company;
use App\Domain\Sourcing\Models\Rfq;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Notification::fake();
    $this->company = Company::factory()->create(['name' => 'Hotel']);
    $this->admin = User::factory()->memberOf($this->company, ['admin'])->create();
    $this->buyer = User::factory()->memberOf($this->company, ['buyer'])->create();
    $this->a = Supplier::factory()->withUser(['email_verified_at' => now()])->create(['name' => 'Proveedor A']);
    $this->b = Supplier::factory()->withUser(['email_verified_at' => now()])->create(['name' => 'Proveedor B']);
    foreach ([$this->a, $this->b] as $s) {
        $this->company->suppliers()->attach($s->id, ['status' => 'active']);
    }
    $pr = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-requests', [
        'title' => 'Toallas', 'priority' => 'normal', 'needed_by' => now()->addDays(9)->toDateString(),
        'items' => [['description' => 'Toalla', 'quantity' => 10, 'unit' => 'pieza', 'estimated_unit_price' => 100]],
    ])->json('data');
    actingInCompany($this->admin, $this->company)->postJson("/api/v1/purchase-requests/{$pr['id']}/approve")->assertOk();
    $this->itemId = $pr['items'][0]['id'];
    $this->rfq = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/rfqs', [
        'purchase_request_id' => $pr['id'], 'due_at' => now()->addDays(2)->toDateTimeString(),
        'supplier_ids' => [$this->a->id, $this->b->id],
    ])->assertCreated()->json('data.id');
});

function quoteAs(Supplier $s, float $price, string $note = '')
{
    $t = test();
    Sanctum::actingAs($s->users->first());

    return $t->postJson("/api/v1/supplier/rfqs/{$t->rfq}/quotation", [
        'tax_rate' => 16, 'delivery_days' => 3, 'payment_terms' => 'Contado', 'valid_until' => now()->addDays(10)->toDateString(),
        'notes' => $note, 'items' => [['purchase_request_item_id' => $t->itemId, 'unit_price' => $price, 'notes' => 'Marca X']],
    ]);
}

it('lets the supplier correct its own quotation before the deadline, in place (CA-5)', function () {
    $id = quoteAs($this->a, 100)->assertCreated()->json('data.id');
    quoteAs($this->a, 90)->assertCreated()->assertJsonPath('data.id', $id)->assertJsonPath('data.total', '1044.00');

    $q = Rfq::find($this->rfq)->quotations()->where('supplier_id', $this->a->id)->sole();
    expect($q->revised_at)->not->toBeNull()->and($q->items)->toHaveCount(1);

    Sanctum::actingAs($this->a->users->first());
    $this->getJson("/api/v1/supplier/rfqs/{$this->rfq}")->assertOk()->assertJsonPath('data.quotation.revised_at', fn ($v) => $v !== null)
        ->assertJsonPath('data.quotation.can_revise', true);
});

it('records the correction in the RFQ history and tells the buyer (CA-5)', function () {
    quoteAs($this->a, 100)->assertCreated();
    quoteAs($this->a, 95)->assertCreated();
    expect(Rfq::find($this->rfq)->statusHistory()->pluck('comment')->implode(' '))->toContain('Proveedor A corrigió su cotización');
    Notification::assertSentTo($this->buyer, \App\Support\Notifications\AppNotification::class,
        fn ($n) => $n->kind === 'quotation_received' && str_contains($n->title, 'corrigió su cotización'));
});

it('rejects corrections after the deadline (CA-5)', function () {
    quoteAs($this->a, 100)->assertCreated();
    Rfq::find($this->rfq)->update(['due_at' => now()->subHour()]);
    quoteAs($this->a, 80)->assertStatus(409);
});

it('shows the result without exposing other suppliers (CA-6)', function () {
    quoteAs($this->a, 100)->assertCreated();
    quoteAs($this->b, 80)->assertCreated();
    $cmp = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/rfqs/{$this->rfq}/comparison")->json('data.quotations');
    $winner = collect($cmp)->firstWhere('supplier.name', 'Proveedor B')['quotation_id'];
    actingInCompany($this->admin, $this->company)->postJson("/api/v1/rfqs/{$this->rfq}/award", ['quotation_id' => $winner, 'reason' => 'Mejor precio'])->assertOk();

    Sanctum::actingAs($this->a->users->first());
    $json = $this->getJson("/api/v1/supplier/rfqs/{$this->rfq}")->assertOk()->assertJsonPath('data.quotation.status', 'discarded')
        ->assertJsonPath('data.quotation.can_revise', false)->getContent();
    expect($json)->not->toContain('Proveedor B')->not->toContain('"80');
});

it('shows the buyer the revision date and the per-item notes in the comparison (CA-3, CA-5)', function () {
    quoteAs($this->a, 100, 'Flete incluido')->assertCreated();
    quoteAs($this->a, 95)->assertCreated();

    $cmp = actingInCompany($this->buyer, $this->company)->getJson("/api/v1/rfqs/{$this->rfq}/comparison")->assertOk()->json('data');
    $q = collect($cmp['quotations'])->firstWhere('supplier.name', 'Proveedor A');
    expect($q['revised_at'])->not->toBeNull()->and(json_encode($cmp))->toContain('Marca X');
});
