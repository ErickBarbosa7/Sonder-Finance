<?php

// Spec 048 · Organizar notificaciones

use App\Domain\Companies\Models\Company;
use App\Models\User;
use App\Support\Notifications\AppNotification;
use App\Support\Notifications\NotificationGroup;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Testing\TestResponse;

beforeEach(function () {
    $this->company = Company::factory()->create();
    $this->admin = User::factory()->memberOf($this->company, ['admin'])->create();
});

function notify(User $user, Company $company, string $kind, string $path, ?string $title = null): void
{
    $user->notify(new AppNotification($kind, $title ?? $kind, ['x'], AppNotification::BUSINESS, $path, $company->id));
}

function listNotifications(string $query = ''): TestResponse
{
    $t = test();

    return actingInCompany($t->admin, $t->company)->getJson('/api/v1/notifications'.$query);
}

it('classifies every kind into a group (CA-1)', function () {
    expect(NotificationGroup::forKind('request_submitted'))->toBe(NotificationGroup::Action)
        ->and(NotificationGroup::forKind('order_accepted'))->toBe(NotificationGroup::Info);

    notify($this->admin, $this->company, 'request_submitted', '/aprobaciones');
    notify($this->admin, $this->company, 'order_accepted', '/ordenes/1');

    $groups = collect(listNotifications()->assertOk()->json('data'))->pluck('group', 'kind');
    expect($groups->all())->toEqual(['request_submitted' => 'action', 'order_accepted' => 'info']);
});

it('counts only unread action notifications in the badge (CA-2)', function () {
    notify($this->admin, $this->company, 'request_submitted', '/aprobaciones');
    notify($this->admin, $this->company, 'quotation_received', '/cotizaciones/1');
    notify($this->admin, $this->company, 'order_accepted', '/ordenes/1');

    listNotifications()->assertJsonPath('meta.unread', 3)->assertJsonPath('meta.unread_action', 2);
});

it('filters by group and status and paginates (CA-3, CA-4)', function () {
    foreach (range(1, 5) as $i) {
        notify($this->admin, $this->company, 'order_accepted', "/ordenes/{$i}");
    }
    notify($this->admin, $this->company, 'request_submitted', '/aprobaciones');
    DatabaseNotification::query()->where('data->kind', 'order_accepted')->limit(2)->get()->each->markAsRead();

    listNotifications('?group=action')->assertJsonCount(1, 'data');
    listNotifications('?group=info')->assertJsonCount(5, 'data');
    listNotifications('?status=read')->assertJsonCount(2, 'data');
    listNotifications('?group=info&status=unread')->assertJsonCount(3, 'data');

    $page = listNotifications('?per_page=4&page=2')->assertOk();
    $page->assertJsonCount(2, 'data')->assertJsonPath('meta.total', 6)->assertJsonPath('meta.last_page', 2)->assertJsonPath('meta.current_page', 2);
});

it('rejects invalid filters and oversized pages', function () {
    listNotifications('?group=nada')->assertUnprocessable();
    listNotifications('?per_page=9999')->assertUnprocessable();
});

it('marks as read the notifications that point to an opened resource (CA-5)', function () {
    notify($this->admin, $this->company, 'quotation_received', '/cotizaciones/7');
    notify($this->admin, $this->company, 'quotation_received', '/cotizaciones/8');
    notify($this->admin, $this->company, 'connection_requested', '/proveedores?vista=solicitudes');

    actingInCompany($this->admin, $this->company)->postJson('/api/v1/notifications/read-by-path', ['path' => '/cotizaciones/7'])
        ->assertOk()->assertJsonPath('meta.unread', 2)->assertJsonPath('meta.unread_action', 2);
    actingInCompany($this->admin, $this->company)->postJson('/api/v1/notifications/read-by-path', ['path' => '/proveedores'])
        ->assertOk()->assertJsonPath('meta.unread', 1);
    actingInCompany($this->admin, $this->company)->postJson('/api/v1/notifications/read-by-path', [])->assertUnprocessable();
});

it('does not touch other people or other companies when reading by path (CA-7)', function () {
    $other = User::factory()->memberOf($this->company, ['buyer'])->create();
    $elsewhere = Company::factory()->create();
    $this->admin->companies()->attach($elsewhere->id);
    notify($other, $this->company, 'quotation_received', '/cotizaciones/7');
    notify($this->admin, $elsewhere, 'quotation_received', '/cotizaciones/7');

    actingInCompany($this->admin, $this->company)->postJson('/api/v1/notifications/read-by-path', ['path' => '/cotizaciones/7'])->assertOk();

    expect($other->unreadNotifications()->count())->toBe(1)
        ->and($this->admin->unreadNotifications()->count())->toBe(1);
});

it('purges only read notifications older than the retention (CA-6)', function () {
    config(['sonder.notifications.retention_days' => 90]);
    foreach (['old-read', 'new-read', 'old-unread'] as $k) {
        notify($this->admin, $this->company, 'order_accepted', "/ordenes/{$k}");
    }
    DatabaseNotification::query()->where('data->path', '/ordenes/old-read')->update(['read_at' => now()->subDays(91)]);
    DatabaseNotification::query()->where('data->path', '/ordenes/new-read')->update(['read_at' => now()->subDays(10)]);
    DatabaseNotification::query()->where('data->path', '/ordenes/old-unread')->update(['created_at' => now()->subDays(200)]);

    $this->artisan('notifications:purge')->assertSuccessful();

    expect(DatabaseNotification::query()->pluck('data')->map(fn ($d) => $d['path'])->sort()->values()->all())
        ->toBe(['/ordenes/new-read', '/ordenes/old-unread']);
});

it('keeps a 304 for the same query and refreshes for another (CA-9)', function () {
    notify($this->admin, $this->company, 'request_submitted', '/aprobaciones');
    $etag = listNotifications()->headers->get('ETag');

    actingInCompany($this->admin, $this->company)->getJson('/api/v1/notifications', ['If-None-Match' => $etag])->assertStatus(304);
    actingInCompany($this->admin, $this->company)->getJson('/api/v1/notifications?group=info', ['If-None-Match' => $etag])->assertOk();
});
