<?php

namespace Database\Seeders;

use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Models\Department;
use App\Domain\Orders\Actions\IssueOrder;
use App\Domain\Requests\Actions\CreatePurchaseRequest;
use App\Domain\Requests\Enums\RequestStatus;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Database\Seeder;

/**
 * Empresa con volumen suficiente para ver el paginador (solicitudes y órdenes: 20 por página; proveedores: 24).
 * No forma parte de DatabaseSeeder. Ejecutar: php artisan db:seed --class=PaginationDemoSeeder
 * Cuentas (contraseña: password): admin.valles@, compras.valles@, solicita.valles@ + @sonder.test
 */
class PaginationDemoSeeder extends Seeder
{
    private const REQUESTS = 26;

    private const SUPPLIERS = 26;

    public function run(): void
    {
        $company = Company::create([
            'name' => 'Distribuidora Tres Valles', 'legal_name' => 'Distribuidora Tres Valles S.A. de C.V.', 'rfc' => 'DTV190815KL4',
            'address' => 'Calle Hidalgo 45, Celaya, Gto.', 'phone' => '4616123456',
        ]);
        $dept = Department::withoutGlobalScopes()->forceCreate(['company_id' => $company->id, 'name' => 'Operaciones']);

        $admin = $this->user($company, $dept, 'Mariana Solís', 'admin.valles@sonder.test', 'admin');
        $buyer = $this->user($company, $dept, 'Héctor Lara', 'compras.valles@sonder.test', 'buyer');
        $requester = $this->user($company, $dept, 'Paola Cruz', 'solicita.valles@sonder.test', 'requester');

        $cities = ['Celaya', 'León', 'Irapuato', 'Salamanca', 'Querétaro', 'Silao', 'Guanajuato'];
        $suppliers = Supplier::factory()->count(self::SUPPLIERS)->create()->each(function (Supplier $s, int $i) use ($company, $cities, $admin) {
            $s->update([
                'name' => 'Proveedor '.str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT).' '.fake()->lastName(),
                'city' => $cities[$i % count($cities)],
                'categories' => [['hardware', 'office', 'cleaning', 'food'][$i % 4]],
                'has_portal' => false,
                'onboarded_by_company_id' => $company->id,
            ]);
            $company->suppliers()->attach($s->id, ['status' => 'active', 'invited_by' => $admin->id, 'invited_at' => now()->subDays(15), 'responded_at' => now()->subDays(14)]);
        });

        app(CurrentCompany::class)->set($company);
        $create = app(CreatePurchaseRequest::class);
        $issue = app(IssueOrder::class);
        $priorities = ['low', 'normal', 'normal', 'high', 'urgent'];

        for ($n = 1; $n <= self::REQUESTS; $n++) {
            $price = random_int(40, 900);
            $request = $create->handle($requester, [
                'title' => "Compra de insumos #{$n}",
                'priority' => $priorities[$n % count($priorities)],
                'needed_by' => now()->addDays(3 + $n)->toDateString(),
                'items' => [['description' => "Insumo de almacén {$n}", 'quantity' => random_int(2, 40), 'unit' => 'pieza', 'estimated_unit_price' => $price]],
            ]);

            // Últimas 4: 2 rechazadas y 2 pendientes. El resto se aprueba y se compra directo.
            if ($n > self::REQUESTS - 2) {
                continue;
            }
            if ($n > self::REQUESTS - 4) {
                $request->transitionTo(RequestStatus::Rejected, $admin, 'Presupuesto agotado este mes.');

                continue;
            }
            $request->transitionTo(RequestStatus::Approved, $admin);
            $issue->direct($buyer, [
                'purchase_request_id' => $request->id,
                'supplier_id' => $suppliers[$n % self::SUPPLIERS]->id,
                'tax_rate' => 16, 'delivery_days' => random_int(1, 10), 'payment_terms' => 'Crédito 30 días',
                'items' => [['purchase_request_item_id' => $request->items()->firstOrFail()->id, 'unit_price' => round($price * 0.95, 2)]],
            ]);
        }
    }

    private function user(Company $company, Department $dept, string $name, string $email, string $role): User
    {
        return User::factory()->memberOf($company, [$role], $dept->id)->create(['name' => $name, 'email' => $email, 'password' => 'password']);
    }
}
