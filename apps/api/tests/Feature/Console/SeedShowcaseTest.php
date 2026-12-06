<?php

use App\Domain\Companies\Models\Company;
use App\Domain\Orders\Enums\ReceiptStatus;
use App\Domain\Orders\Models\PurchaseOrder;
use App\Domain\Orders\Models\Receipt;
use App\Domain\Requests\Models\PurchaseRequest;
use App\Domain\Sourcing\Enums\RfqStatus;
use App\Domain\Sourcing\Models\Quotation;
use App\Domain\Sourcing\Models\Rfq;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Tenancy\CurrentCompany;
use Database\Seeders\ShowcaseData;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;

function seedShowcase(): void
{
    test()->artisan('sonder:demo-seed')->assertSuccessful();
}

test('CA-1 siembra los datos e imprime accesos y contraseña', function () {
    $this->artisan('sonder:demo-seed')
        ->expectsOutputToContain('Datos de demostración listos.')
        ->expectsOutputToContain('admin@demo.sonder.mx')
        ->expectsOutputToContain('se muestra solo ahora')
        ->assertSuccessful();

    expect(Company::whereIn('rfc', ShowcaseData::companyRfcs())->count())->toBe(2)
        ->and(User::whereIn('email', ShowcaseData::emails())->count())->toBe(count(ShowcaseData::emails()));
});

test('CA-2 en producción exige DEMO_SEED_ENABLED o --force', function () {
    $this->app['env'] = 'production';
    config(['sonder.demo_seed_enabled' => false]);

    $this->artisan('sonder:demo-seed')
        ->expectsOutputToContain('DEMO_SEED_ENABLED')
        ->assertExitCode(1);

    expect(Company::whereIn('rfc', ShowcaseData::companyRfcs())->exists())->toBeFalse();

    config(['sonder.demo_seed_enabled' => true]);
    $this->artisan('sonder:demo-seed')->assertSuccessful();
});

test('CA-2 --force salta la protección de producción', function () {
    $this->app['env'] = 'production';
    config(['sonder.demo_seed_enabled' => false]);

    $this->artisan('sonder:demo-seed', ['--force' => true])->expectsConfirmation('Estás en producción. Esto crea cuentas demo con una contraseña conocida. ¿Continuar?', 'yes')->assertSuccessful();

    expect(Company::whereIn('rfc', ShowcaseData::companyRfcs())->count())->toBe(2);
});

test('RN-7 --force en producción no siembra si no se confirma', function () {
    $this->app['env'] = 'production';
    config(['sonder.demo_seed_enabled' => false]);

    $this->artisan('sonder:demo-seed', ['--force' => true])
        ->expectsConfirmation('Estás en producción. Esto crea cuentas demo con una contraseña conocida. ¿Continuar?', 'no')
        ->assertExitCode(1);

    expect(Company::whereIn('rfc', ShowcaseData::companyRfcs())->exists())->toBeFalse();
});

test('RN-5 la contraseña viene del entorno o se genera, y cada siembra imprime la suya', function () {
    config(['sonder.demo_seed_password' => 'ClaveDemo123']);
    $this->artisan('sonder:demo-seed')->expectsOutputToContain('ClaveDemo123')->assertSuccessful();
    expect(Hash::check('ClaveDemo123', User::where('email', 'admin@demo.sonder.mx')->firstOrFail()->password))->toBeTrue();

    config(['sonder.demo_seed_password' => null]);
    $this->artisan('sonder:demo-seed', ['--fresh' => true])->assertSuccessful();
    expect(Hash::check('ClaveDemo123', User::where('email', 'admin@demo.sonder.mx')->firstOrFail()->password))->toBeFalse();
});

test('--hide-password no imprime la clave y exige DEMO_SEED_PASSWORD', function () {
    config(['sonder.demo_seed_password' => null]);
    $this->artisan('sonder:demo-seed', ['--hide-password' => true])->assertExitCode(1);
    expect(Company::whereIn('rfc', ShowcaseData::companyRfcs())->exists())->toBeFalse();

    config(['sonder.demo_seed_password' => 'ClaveDemo123']);
    $this->artisan('sonder:demo-seed', ['--hide-password' => true])
        ->doesntExpectOutputToContain('ClaveDemo123')
        ->assertSuccessful();
    expect(Hash::check('ClaveDemo123', User::where('email', 'admin@demo.sonder.mx')->firstOrFail()->password))->toBeTrue();
});

test('CA-3 aborta si ya existen y --fresh no duplica', function () {
    seedShowcase();

    $this->artisan('sonder:demo-seed')
        ->expectsOutputToContain('ya existen')
        ->assertExitCode(1);

    $this->artisan('sonder:demo-seed', ['--fresh' => true])->assertSuccessful();

    expect(Company::whereIn('rfc', ShowcaseData::companyRfcs())->count())->toBe(2)
        ->and(User::whereIn('email', ShowcaseData::emails())->count())->toBe(count(ShowcaseData::emails()))
        ->and(PurchaseRequest::withoutGlobalScopes()->count())->toBe(12);
});

test('CA-4 no envía correo real y crea notificaciones in-app', function () {
    Mail::fake();

    seedShowcase();

    expect(config('mail.default'))->toBe('array');

    $requester = User::where('email', 'solicita@demo.sonder.mx')->firstOrFail();
    expect(DB::table('notifications')->where('notifiable_id', $requester->id)->count())->toBeGreaterThan(0);
});

test('CA-5 cuentas verificadas, con contraseña única y rol por empresa', function () {
    config(['sonder.demo_seed_password' => 'ClaveDemo123']);
    seedShowcase();

    foreach (ShowcaseData::MEMBERS as $member) {
        $user = User::where('email', $member['email'])->firstOrFail();
        expect($user->email_verified_at)->not->toBeNull()
            ->and(Hash::check('ClaveDemo123', $user->password))->toBeTrue();

        $company = Company::where('rfc', ShowcaseData::COMPANIES[$member['company']]['rfc'])->firstOrFail();
        setPermissionsTeamId($company->id);
        $user->unsetRelation('roles');

        expect($user->hasRole($member['role']))->toBeTrue();
    }

    setPermissionsTeamId(null);
});

test('CA-6 dos empresas, ocho proveedores y vínculos active e invited', function () {
    seedShowcase();

    expect(Company::whereIn('rfc', ShowcaseData::companyRfcs())->count())->toBe(2)
        ->and(Supplier::whereIn('rfc', ShowcaseData::supplierRfcs())->count())->toBe(8)
        ->and(Supplier::whereIn('rfc', ShowcaseData::supplierRfcs())->where('has_portal', false)->count())->toBeGreaterThan(0);

    $statuses = DB::table('company_supplier')->pluck('status')->unique()->values()->all();

    expect($statuses)->toContain('active')->toContain('invited');
});

test('CA-7 las solicitudes cubren los siete estados', function () {
    seedShowcase();

    $statuses = PurchaseRequest::withoutGlobalScopes()->get()
        ->pluck('status')->map(fn ($status) => $status->value)->unique()->sort()->values()->all();

    expect($statuses)->toBe(['approved', 'cancelled', 'completed', 'in_sourcing', 'ordered', 'pending', 'rejected']);
});

test('CA-8 hay tres RFQs y la más barata no es la más rápida', function () {
    seedShowcase();

    $rfqs = Rfq::withoutGlobalScopes()->get();
    $open = $rfqs->filter(fn (Rfq $rfq) => $rfq->status === RfqStatus::Open);

    expect($rfqs)->toHaveCount(3)
        ->and($open)->toHaveCount(2)
        ->and(Quotation::withoutGlobalScopes()->count())->toBe(7);

    foreach ($open as $rfq) {
        $quotes = $rfq->quotations()->get();
        $cheapest = $quotes->sortBy(fn ($quote) => (float) $quote->total)->first();
        $fastest = $quotes->sortBy('delivery_days')->first();

        expect($cheapest->id)->not->toBe($fastest->id);
    }
});

test('CA-9 seis órdenes con todos los estados y una recepción parcial', function () {
    seedShowcase();

    $orders = PurchaseOrder::withoutGlobalScopes()->get();
    $statuses = $orders->pluck('status')->map(fn ($status) => $status->value)->unique()->sort()->values()->all();

    expect($orders)->toHaveCount(6)
        ->and($statuses)->toBe(['accepted', 'closed', 'delivered', 'in_progress', 'issued']);

    $partial = Receipt::query()->whereIn('purchase_order_id', $orders->pluck('id'))->get()
        ->contains(fn (Receipt $receipt) => $receipt->status === ReceiptStatus::Partial);

    expect($partial)->toBeTrue();
});

test('CA-10 cada perfil recibe notificaciones in-app', function () {
    seedShowcase();

    foreach (ShowcaseData::emails() as $email) {
        $user = User::where('email', $email)->firstOrFail();

        expect(DB::table('notifications')->where('notifiable_id', $user->id)->count())
            ->toBeGreaterThan(0, "Sin notificaciones para {$email}");
    }
});

test('CA-11 es determinista y usa fechas relativas a hoy', function () {
    seedShowcase();

    $request = PurchaseRequest::withoutGlobalScopes()
        ->where('title', 'Cemento y varilla para losa nivel 2')
        ->firstOrFail();
    $rfq = Rfq::withoutGlobalScopes()->where('purchase_request_id', $request->id)->firstOrFail();

    expect($request->needed_by->isFuture())->toBeTrue()
        ->and($rfq->due_at->isFuture())->toBeTrue();

    $titles = PurchaseRequest::withoutGlobalScopes()->orderBy('id')->pluck('title')->all();

    $this->artisan('sonder:demo-seed', ['--fresh' => true])->assertSuccessful();

    expect(PurchaseRequest::withoutGlobalScopes()->orderBy('id')->pluck('title')->all())->toBe($titles);
});

test('CA-12 no usa factories ni fake', function () {
    $source = file_get_contents(base_path('database/seeders/ShowcaseSeeder.php'))
        .file_get_contents(base_path('database/seeders/ShowcaseData.php'));

    expect($source)->not->toContain('fake(')
        ->not->toContain('Factory::')
        ->not->toContain('::factory(');
});

test('CA-13 el comando expone seguridad y recreación', function () {
    $command = app(Kernel::class)->all()['sonder:demo-seed'];

    expect(config('sonder'))->toHaveKey('demo_seed_enabled')
        ->and($command->getDefinition()->hasOption('fresh'))->toBeTrue()
        ->and($command->getDefinition()->hasOption('force'))->toBeTrue();
});

test('CA-14 corre sobre PostgreSQL y limpia el contexto de empresa', function () {
    expect(DB::connection()->getDriverName())->toBe('pgsql');

    seedShowcase();

    expect(app(CurrentCompany::class)->get())->toBeNull()
        ->and(getPermissionsTeamId())->toBeNull();
});
