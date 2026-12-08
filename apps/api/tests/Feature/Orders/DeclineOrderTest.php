<?php

// Spec 071 · El proveedor no puede surtir una orden

use App\Domain\Companies\Models\Company;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    Notification::fake();
    $this->company = Company::factory()->create();
    $this->employee = User::factory()->memberOf($this->company, ['requester'])->create();
    $this->approver = User::factory()->memberOf($this->company, ['admin'])->create();
    $this->buyer = User::factory()->memberOf($this->company, ['buyer'])->create();
    $this->aceros = Supplier::factory()->withUser()->create(['name' => 'Aceros']);
    $this->cementos = Supplier::factory()->withUser()->create(['name' => 'Cementos']);
    $this->company->suppliers()->attach([$this->aceros->id => ['status' => 'active'], $this->cementos->id => ['status' => 'active']]);

    $this->pr = actingInCompany($this->employee, $this->company)->postJson('/api/v1/purchase-requests', [
        'title' => 'Cemento', 'priority' => 'normal', 'needed_by' => now()->addDays(7)->toDateString(),
        'items' => [['description' => 'Cemento', 'quantity' => 10, 'unit' => 'saco']],
    ])->json('data');
    actingInCompany($this->approver, $this->company)->postJson("/api/v1/purchase-requests/{$this->pr['id']}/approve")->assertOk();
});

/** RFQ con dos cotizaciones; adjudica a Aceros y emite la OC. Devuelve [rfqId, orderId, quoteAceros, quoteCementos]. */
function issuedFromRfq(): array
{
    $t = test();
    $rfq = actingInCompany($t->buyer, $t->company)->postJson('/api/v1/rfqs', [
        'purchase_request_id' => $t->pr['id'], 'due_at' => now()->addDays(3)->toIso8601String(), 'supplier_ids' => [$t->aceros->id, $t->cementos->id],
    ])->json('data.id');

    $quote = function (Supplier $s, float $price) use ($t, $rfq) {
        Sanctum::actingAs($s->users->first());

        return $t->postJson("/api/v1/supplier/rfqs/{$rfq}/quotation", [
            'tax_rate' => 16, 'delivery_days' => 5, 'payment_terms' => 'Contado', 'valid_until' => now()->addDays(15)->toDateString(),
            'items' => [['purchase_request_item_id' => $t->pr['items'][0]['id'], 'unit_price' => $price]],
        ])->assertCreated()->json('data.id');
    };
    $qa = $quote($t->aceros, 200);
    $qc = $quote($t->cementos, 220);

    actingInCompany($t->buyer, $t->company)->postJson("/api/v1/rfqs/{$rfq}/award", ['quotation_id' => $qa])->assertOk();
    $order = actingInCompany($t->buyer, $t->company)->postJson('/api/v1/purchase-orders', ['quotation_id' => $qa])->assertCreated()->json('data.id');

    return [$rfq, $order, $qa, $qc];
}

function declineAs(Supplier $supplier, int $order, array $body)
{
    Sanctum::actingAs($supplier->users->first());

    return test()->postJson("/api/v1/supplier/purchase-orders/{$order}/decline", $body);
}

it('lets the supplier decline an issued order with a reason (CA-2, CA-3)', function () {
    [, $order] = issuedFromRfq();

    declineAs($this->aceros, $order, ['reason' => 'out_of_stock'])->assertOk()
        ->assertJsonPath('data.status', 'declined')
        ->assertJsonPath('data.decline.reason_label', 'Sin existencia')
        ->assertJsonPath('data.next_supplier_status', null);

    // Ya no puede moverla.
    $this->postJson("/api/v1/supplier/purchase-orders/{$order}/status", ['status' => 'accepted'])->assertStatus(409);
});

it('requires a reason, and a note when the reason is other (CA-2)', function () {
    [, $order] = issuedFromRfq();

    declineAs($this->aceros, $order, [])->assertUnprocessable()->assertJsonValidationErrors('reason');
    declineAs($this->aceros, $order, ['reason' => 'other'])->assertUnprocessable()->assertJsonValidationErrors('note');
    declineAs($this->aceros, $order, ['reason' => 'other', 'note' => 'Cerramos por inventario'])->assertOk()
        ->assertJsonPath('data.decline.note', 'Cerramos por inventario');
});

it('refuses to decline once the order was accepted (CA-4, RN-1)', function () {
    [, $order] = issuedFromRfq();
    Sanctum::actingAs($this->aceros->users->first());
    $this->postJson("/api/v1/supplier/purchase-orders/{$order}/status", ['status' => 'accepted'])->assertOk();

    declineAs($this->aceros, $order, ['reason' => 'price_changed'])->assertStatus(409);
});

it('notifies who created the order with the reason (CA-5)', function () {
    [, $order] = issuedFromRfq();
    declineAs($this->aceros, $order, ['reason' => 'cannot_meet_date'])->assertOk();

    Notification::assertSentTo($this->buyer, AppNotification::class, fn (AppNotification $n) => $n->kind === 'order_declined');
});

it('reopens the RFQ so the buyer can choose another quotation (CA-7, CA-8, CA-10)', function () {
    [$rfq, $order, $qa, $qc] = issuedFromRfq();
    declineAs($this->aceros, $order, ['reason' => 'out_of_stock'])->assertOk();

    $buyer = actingInCompany($this->buyer, $this->company);
    $buyer->getJson("/api/v1/purchase-requests/{$this->pr['id']}")->assertJsonPath('data.status', 'in_sourcing');
    $cmp = $buyer->getJson("/api/v1/rfqs/{$rfq}/comparison")->assertOk();
    expect(collect($cmp->json('data.quotations'))->pluck('status', 'quotation_id')->all())->toBe([$qa => 'withdrawn', $qc => 'submitted'])
        ->and(collect($cmp->json('data.quotations'))->firstWhere('quotation_id', $qa)['badges'])->toBe([]);

    $buyer->postJson("/api/v1/rfqs/{$rfq}/award", ['quotation_id' => $qa])->assertStatus(409);

    Notification::fake();
    $buyer->postJson("/api/v1/rfqs/{$rfq}/award", ['quotation_id' => $qc])->assertOk();
    $new = $buyer->postJson('/api/v1/purchase-orders', ['quotation_id' => $qc])->assertCreated();
    $new->assertJsonPath('data.replaces_order.id', $order);

    // Solo el nuevo ganador recibe aviso de cotización elegida.
    Notification::assertSentTo($this->cementos->users->first(), AppNotification::class, fn (AppNotification $n) => $n->kind === 'quotation_selected');
    Notification::assertNotSentTo($this->aceros->users->first(), AppNotification::class, fn (AppNotification $n) => $n->kind === 'quotation_discarded');
});

it('returns a direct purchase to approved so the buyer can quote or buy again (CA-6, CA-10)', function () {
    $order = actingInCompany($this->buyer, $this->company)->postJson('/api/v1/purchase-orders', [
        'purchase_request_id' => $this->pr['id'], 'supplier_id' => $this->cementos->id, 'tax_rate' => 16, 'payment_terms' => 'Contado',
        'items' => [['purchase_request_item_id' => $this->pr['items'][0]['id'], 'unit_price' => 200]],
    ])->assertCreated()->json('data.id');

    declineAs($this->cementos, $order, ['reason' => 'price_changed'])->assertOk();

    actingInCompany($this->buyer, $this->company)->getJson("/api/v1/purchase-requests/{$this->pr['id']}")
        ->assertJsonPath('data.status', 'approved')->assertJsonPath('data.purchase_order_id', null);
});

it('does not let another supplier decline the order', function () {
    [, $order] = issuedFromRfq();

    declineAs($this->cementos, $order, ['reason' => 'out_of_stock'])->assertNotFound();
});
