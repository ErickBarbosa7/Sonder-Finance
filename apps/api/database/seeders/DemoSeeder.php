<?php

namespace Database\Seeders;

use App\Domain\Companies\Models\Company;
use App\Domain\Companies\Models\Department;
use App\Domain\Orders\Actions\IssueOrder;
use App\Domain\Orders\Actions\RegisterReceipt;
use App\Domain\Orders\Enums\OrderStatus;
use App\Domain\Requests\Actions\CreatePurchaseRequest;
use App\Domain\Requests\Enums\RequestStatus;
use App\Domain\Requests\Models\PurchaseRequest;
use App\Domain\Sourcing\Actions\CreateRfq;
use App\Domain\Sourcing\Actions\SubmitQuotation;
use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use App\Support\Tenancy\CurrentCompany;
use Illuminate\Database\Seeder;

/** Datos de demostración. Contraseña de todas las cuentas: password */
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        $bajio = Company::create([
            'name' => 'Constructora del Bajío',
            'legal_name' => 'Constructora del Bajío S.A. de C.V.',
            'rfc' => 'CBA150312AB1',
            'address' => 'Blvd. Adolfo López Mateos 1200, León, Gto.',
            'phone' => '4771234567',
        ]);
        $obra = $this->department($bajio, 'Construcción');
        $admin = $this->department($bajio, 'Administración');
        $this->department($bajio, 'Mantenimiento');

        // Spec 009: un usuario por rol.
        $approver = $this->user($bajio, 'Erick Barbosa', 'admin@sonder.test', ['admin'], $admin);
        $this->user($bajio, 'Laura Méndez', 'compras@sonder.test', ['buyer'], $admin);
        $juan = $this->user($bajio, 'Juan Pérez', 'empleado@sonder.test', ['requester'], $obra);

        $this->requests($bajio, $juan, $juan, $approver);
        $this->suppliers($bajio);
        $this->sourcing($bajio, $approver);
        $this->orders($bajio, $juan, $approver);

        $this->hotel();
    }

    /**
     * Segunda empresa, de otro giro: un hotel. Mismo flujo completo para ver que Sonder sirve a cualquier empresa.
     * hotel@ (admin), compras.hotel@ (comprador), recepcion@ (solicitante).
     */
    private function hotel(): void
    {
        $hotel = Company::create([
            'name' => 'Hotel Sierra Azul', 'legal_name' => 'Hotelera Sierra Azul S.A. de C.V.', 'rfc' => 'HSA180101XY2',
            'address' => 'Av. Juárez 300, Guanajuato, Gto.', 'phone' => '4737321000',
        ]);
        $gerencia = $this->department($hotel, 'Gerencia');
        $amaLlaves = $this->department($hotel, 'Ama de llaves');
        $this->department($hotel, 'Alimentos y bebidas');

        $admin = $this->user($hotel, 'Ana Torres', 'hotel@sonder.test', ['admin'], $gerencia);
        $buyer = $this->user($hotel, 'Carlos Vega', 'compras.hotel@sonder.test', ['buyer'], $gerencia);
        $rosa = $this->user($hotel, 'Rosa Medina', 'recepcion@sonder.test', ['requester'], $amaLlaves);

        // Proveedores del giro hotelero + Papelería Lux, que ya existe en Sonder (mismo proveedor, dos clientes).
        $data = [
            ['Blancos del Centro', 'BDC160404TT1', 'León', ['cleaning', 'services'], 'blancos@sonder.test', 'Marta Gil'],
            ['Amenidades Premium', 'APR190707AM2', 'Querétaro', ['cleaning'], 'amenidades@sonder.test', 'Iván Soto'],
            ['Textiles Bajío', 'TBA170303TX3', 'Irapuato', ['furniture', 'services'], 'textiles@sonder.test', 'Lucía Paz'],
        ];
        foreach ($data as [$name, $rfc, $city, $categories, $email, $contact]) {
            $supplier = Supplier::create([
                'name' => $name, 'legal_name' => "{$name} S.A. de C.V.", 'rfc' => $rfc, 'city' => $city,
                'email' => $email, 'phone' => '473'.random_int(1000000, 9999999), 'categories' => $categories,
                'description' => "Proveedor de {$city} para hoteles y restaurantes.",
            ]);
            $supplier->users()->attach(User::factory()->supplier()->create(['name' => $contact, 'email' => $email, 'password' => 'password'])->id);
        }
        // Proveedor sin acceso a Sonder (spec 012): compras captura su cotización.
        Supplier::create([
            'name' => 'Lavandería Don Pepe', 'legal_name' => 'José Pérez Luna', 'rfc' => 'PELJ700101AB1', 'city' => 'Guanajuato',
            'email' => null, 'phone' => '4731234567', 'categories' => ['services', 'cleaning'], 'onboarded_by_company_id' => $hotel->id, 'has_portal' => false,
        ]);
        $linked = Supplier::whereIn('rfc', ['BDC160404TT1', 'APR190707AM2', 'TBA170303TX3', 'PLU200101AA1', 'PELJ700101AB1'])->get()->keyBy('rfc');
        foreach ($linked as $supplier) {
            $hotel->suppliers()->attach($supplier->id, ['status' => 'active', 'invited_at' => now()->subDays(20), 'responded_at' => now()->subDays(19)]);
        }

        // Proveedor dado de alta por el hotel que aún no activa su cuenta: se puede editar o quitar (spec 016).
        $cafe = Supplier::create([
            'name' => 'Café de Altura', 'legal_name' => 'Café de Altura S. de R.L.', 'rfc' => 'CAL200202CF1', 'city' => 'Guanajuato',
            'email' => 'ventas@cafedealtura.test', 'phone' => null, 'categories' => ['food'], 'onboarded_by_company_id' => $hotel->id,
        ]);
        $cafe->users()->attach(User::factory()->supplier()->create(['name' => 'Tomás Ruiz', 'email' => 'ventas@cafedealtura.test', 'email_verified_at' => null])->id);
        $hotel->suppliers()->attach($cafe->id, ['status' => 'active', 'invited_by' => $buyer->id, 'invited_at' => now()->subDay(), 'responded_at' => now()->subDay()]);

        app(CurrentCompany::class)->set($hotel);
        $create = app(CreatePurchaseRequest::class);
        $day = fn (int $d) => now()->addDays($d)->toDateString();

        // 1) Aprobada y en cotización con 3 respuestas: el comparador muestra más barata ≠ más rápida y una que rebasa lo estimado.
        $toallas = $create->handle($rosa, [
            'title' => 'Toallas y sábanas para temporada alta', 'priority' => 'high', 'needed_by' => $day(12),
            'justification' => 'Ocupación al 95% en diciembre; reponer blancos desgastados.',
            'items' => [
                ['description' => 'Toalla de baño 100% algodón 70x140', 'quantity' => 120, 'unit' => 'pieza', 'estimated_unit_price' => 185],
                ['description' => 'Juego de sábanas matrimonial 200 hilos', 'quantity' => 60, 'unit' => 'juego', 'estimated_unit_price' => 420],
            ],
        ]);
        $toallas->transitionTo(RequestStatus::Approved, $admin, 'Adelante, es prioridad para diciembre.');
        $rfq = app(CreateRfq::class)->handle($buyer, [
            'purchase_request_id' => $toallas->id,
            'due_at' => now()->addDays(3)->setTime(17, 0)->toDateTimeString(),
            'notes' => 'Entregar en almacén del hotel, puerta de servicio.',
            'supplier_ids' => $linked->only(['BDC160404TT1', 'APR190707AM2', 'TBA170303TX3', 'PELJ700101AB1'])->pluck('id')->values()->all(),
        ]);
        $items = $toallas->items()->get()->values();
        foreach ([
            ['BDC160404TT1', [172, 398], 8, 'Crédito 30 días'],
            ['TBA170303TX3', [189, 405], 3, 'Contado contra entrega'],
            ['APR190707AM2', [205, 455], 5, '50% anticipo, 50% contra entrega'],
        ] as [$rfc, $prices, $days, $terms]) {
            $supplier = $linked[$rfc];
            app(SubmitQuotation::class)->handle($rfq, $supplier, $supplier->users()->firstOrFail(), [
                'tax_rate' => 16, 'delivery_days' => $days, 'payment_terms' => $terms, 'valid_until' => now()->addDays(20)->toDateString(),
                'items' => $items->map(fn ($item, $i) => ['purchase_request_item_id' => $item->id, 'unit_price' => $prices[$i]])->all(),
            ]);
        }

        // 2) Pendiente de aprobar: el admin la ve en Aprobaciones.
        $create->handle($rosa, [
            'title' => 'Amenidades para habitaciones', 'priority' => 'normal', 'needed_by' => $day(7),
            'items' => [
                ['description' => 'Kit de amenidades (shampoo, jabón, crema)', 'quantity' => 500, 'unit' => 'kit', 'estimated_unit_price' => 28],
                ['description' => 'Pantuflas desechables', 'quantity' => 300, 'unit' => 'par', 'estimated_unit_price' => 15],
            ],
        ]);

        // 3) Compra directa ya recibida completa: orden cerrada.
        $papel = $create->handle($rosa, [
            'title' => 'Papelería para recepción', 'priority' => 'low', 'needed_by' => $day(4),
            'items' => [['description' => 'Hojas de registro de huésped (block)', 'quantity' => 20, 'unit' => 'block', 'estimated_unit_price' => 65]],
        ]);
        $papel->transitionTo(RequestStatus::Approved, $admin);
        $lux = $linked['PLU200101AA1'];
        $order = app(IssueOrder::class)->direct($buyer, [
            'purchase_request_id' => $papel->id, 'supplier_id' => $lux->id, 'tax_rate' => 16, 'delivery_days' => 1,
            'payment_terms' => 'Contado', 'items' => [['purchase_request_item_id' => $papel->items()->firstOrFail()->id, 'unit_price' => 60]],
        ]);
        $luxUser = $lux->users()->firstOrFail();
        $order->transitionTo(OrderStatus::Accepted, $luxUser);
        $order->transitionTo(OrderStatus::InProgress, $luxUser);
        $order->transitionTo(OrderStatus::Delivered, $luxUser);
        app(RegisterReceipt::class)->handle($order, $buyer, [
            ['purchase_order_item_id' => $order->items()->firstOrFail()->id, 'quantity' => 20],
        ], 'Llegó completo.');

        // 4) Rechazada con motivo.
        $create->handle($rosa, [
            'title' => 'Cafetera para lobby', 'priority' => 'low', 'needed_by' => $day(20),
            'items' => [['description' => 'Cafetera de goteo industrial', 'quantity' => 1, 'unit' => 'pieza', 'estimated_unit_price' => 6500]],
        ])->transitionTo(RequestStatus::Rejected, $admin, 'Usemos la de cocina por ahora; lo vemos en enero.');
    }

    private function department(Company $company, string $name): Department
    {
        return Department::withoutGlobalScopes()->forceCreate(['company_id' => $company->id, 'name' => $name]);
    }

    /** RFQ con 2 cotizaciones recibidas y 1 proveedor que declinó: el comparador queda listo para la demo. */
    private function sourcing(Company $bajio, User $approver): void
    {
        app(CurrentCompany::class)->set($bajio);
        $buyer = User::firstWhere('email', 'compras@sonder.test');
        $cemento = PurchaseRequest::where('title', 'like', 'Cemento%')->firstOrFail();
        $suppliers = Supplier::whereIn('rfc', ['ACE150312AB1', 'CAL120505XY3', 'SIB180901QW2'])->get()->keyBy('rfc');

        $rfq = app(CreateRfq::class)->handle($buyer, [
            'purchase_request_id' => $cemento->id,
            'due_at' => now()->addDays(2)->setTime(18, 0)->toDateTimeString(),
            'notes' => 'Entrega en obra: Blvd. Campestre 2050, León. Incluir flete.',
            'supplier_ids' => $suppliers->pluck('id')->all(),
        ]);

        $items = $cemento->items()->get();
        $quote = function (string $rfc, array $prices, int $days, string $terms, int $taxRate = 16) use ($rfq, $suppliers, $items) {
            $supplier = $suppliers[$rfc];
            app(SubmitQuotation::class)->handle($rfq, $supplier, $supplier->users()->firstOrFail(), [
                'tax_rate' => $taxRate, 'delivery_days' => $days, 'payment_terms' => $terms,
                'valid_until' => now()->addDays(15)->toDateString(),
                'notes' => $rfc === 'CAL120505XY3' ? 'Flete incluido. Descarga con montacargas.' : null,
                'items' => $items->values()->map(fn ($item, $i) => ['purchase_request_item_id' => $item->id, 'unit_price' => $prices[$i]])->all(),
            ]);
        };
        $quote('ACE150312AB1', [218, 139], 4, 'Crédito 30 días');
        $quote('CAL120505XY3', [209, 152], 2, 'Contado contra entrega');
        $rfq->suppliers()->updateExistingPivot($suppliers['SIB180901QW2']->id, ['status' => 'declined', 'responded_at' => now()]);

        // Segunda solicitud aprobada sin RFQ: para crear una en vivo durante la demo.
        PurchaseRequest::where('title', 'Equipo de protección personal')->firstOrFail()
            ->transitionTo(RequestStatus::Approved, $approver, 'Urgente, adelante.');
    }

    /** Dos OC de compra directa con Aceros: una por aceptar y otra en proceso con recepción parcial. */
    private function orders(Company $bajio, User $juan, User $approver): void
    {
        app(CurrentCompany::class)->set($bajio);
        $buyer = User::firstWhere('email', 'compras@sonder.test');
        $aceros = Supplier::firstWhere('rfc', 'ACE150312AB1');
        $supplierUser = $aceros->users()->firstOrFail();
        $create = app(CreatePurchaseRequest::class);
        $issue = app(IssueOrder::class);

        $order = function (string $title, array $items, array $prices, string $terms, int $days) use ($create, $issue, $juan, $approver, $buyer, $aceros) {
            $request = $create->handle($juan, [
                'title' => $title, 'priority' => 'normal', 'needed_by' => now()->addDays(8)->toDateString(), 'items' => $items,
            ]);
            $request->transitionTo(RequestStatus::Approved, $approver);

            return $issue->direct($buyer, [
                'purchase_request_id' => $request->id, 'supplier_id' => $aceros->id, 'tax_rate' => 16,
                'delivery_days' => $days, 'payment_terms' => $terms,
                'items' => $request->items()->get()->values()->map(fn ($item, $i) => ['purchase_request_item_id' => $item->id, 'unit_price' => $prices[$i]])->all(),
            ]);
        };

        $order('Malla electrosoldada para firme', [
            ['description' => 'Malla 6x6-10/10 rollo', 'quantity' => 4, 'unit' => 'rollo', 'estimated_unit_price' => 2100],
        ], [2050], 'Crédito 30 días', 3);

        $alambre = $order('Alambre y clavos para cimbra', [
            ['description' => 'Alambre recocido calibre 16', 'quantity' => 50, 'unit' => 'kg', 'estimated_unit_price' => 38],
            ['description' => 'Clavo para madera 2.5"', 'quantity' => 25, 'unit' => 'kg', 'estimated_unit_price' => 42],
        ], [36, 40], 'Contado contra entrega', 2);
        $alambre->transitionTo(OrderStatus::Accepted, $supplierUser);
        $alambre->transitionTo(OrderStatus::InProgress, $supplierUser);
        $alambre->transitionTo(OrderStatus::Delivered, $supplierUser);
        $items = $alambre->items()->get();
        app(RegisterReceipt::class)->handle($alambre, $buyer, [
            ['purchase_order_item_id' => $items[0]->id, 'quantity' => 50],
            ['purchase_order_item_id' => $items[1]->id, 'quantity' => 15],
        ], 'Faltaron 10 kg de clavo, llegan mañana.');
    }

    private function suppliers(Company $bajio): void
    {
        $data = [
            ['Aceros del Centro', 'ACE150312AB1', 'León', ['construction', 'hardware'], 'proveedor@sonder.test', 'Pedro Ruiz', 'active'],
            ['Cementos y Agregados León', 'CAL120505XY3', 'León', ['construction'], 'cementos@sonder.test', 'Sofía Herrera', 'active'],
            ['Seguridad Industrial Bajío', 'SIB180901QW2', 'Irapuato', ['safety'], 'seguridad@sonder.test', 'Luis Mora', 'active'],
            ['Ferretería La Tuerca', 'FLT110210ZZ9', 'Silao', ['hardware', 'electrical', 'plumbing'], 'tuerca@sonder.test', 'Ana Ríos', 'invited'],
            ['Papelería Lux', 'PLU200101AA1', 'Guanajuato', ['office'], 'lux@sonder.test', 'Jorge Lux', null],
        ];

        foreach ($data as [$name, $rfc, $city, $categories, $email, $contact, $link]) {
            $supplier = Supplier::create([
                'name' => $name, 'legal_name' => "{$name} S.A. de C.V.", 'rfc' => $rfc, 'city' => $city,
                'email' => $email, 'phone' => '477'.random_int(1000000, 9999999), 'categories' => $categories,
                'description' => "Proveedor de {$city} con entregas en todo el Bajío.",
            ]);
            $supplier->users()->attach(User::factory()->supplier()->create([
                'name' => $contact, 'email' => $email, 'password' => 'password',
            ])->id);

            if ($link) {
                $bajio->suppliers()->attach($supplier->id, [
                    'status' => $link, 'invited_at' => now()->subDays(10),
                    'responded_at' => $link === 'active' ? now()->subDays(9) : null,
                ]);
            }
        }
    }

    private function requests(Company $company, User $juan, User $maria, User $approver): void
    {
        app(CurrentCompany::class)->set($company);
        $create = app(CreatePurchaseRequest::class);
        $day = fn (int $d) => now()->addDays($d)->toDateString();

        $cemento = $create->handle($juan, [
            'title' => 'Cemento y varilla para losa nivel 2', 'priority' => 'high', 'needed_by' => $day(5),
            'justification' => 'Colado programado para el lunes.',
            'items' => [
                ['description' => 'Cemento gris 50 kg', 'quantity' => 100, 'unit' => 'saco', 'estimated_unit_price' => 220],
                ['description' => 'Varilla corrugada 3/8"', 'quantity' => 80, 'unit' => 'pieza', 'estimated_unit_price' => 145],
            ],
        ]);
        $cemento->transitionTo(RequestStatus::Approved, $approver, 'Adelante, prioridad para la losa.');

        $create->handle($maria, [
            'title' => 'Equipo de protección personal', 'priority' => 'urgent', 'needed_by' => $day(2),
            'justification' => 'Ingresan 6 trabajadores nuevos.',
            'items' => [
                ['description' => 'Casco de seguridad', 'quantity' => 6, 'unit' => 'pieza', 'estimated_unit_price' => 180],
                ['description' => 'Chaleco reflejante', 'quantity' => 6, 'unit' => 'pieza', 'estimated_unit_price' => 95],
                ['description' => 'Botas con casquillo', 'quantity' => 6, 'unit' => 'par', 'estimated_unit_price' => 650],
            ],
        ]);

        $create->handle($juan, [
            'title' => 'Renta de revolvedora', 'priority' => 'normal', 'needed_by' => $day(10),
            'items' => [['description' => 'Revolvedora 1 saco (renta semanal)', 'quantity' => 2, 'unit' => 'servicio', 'estimated_unit_price' => 1800]],
        ]);

        $pintura = $create->handle($maria, [
            'title' => 'Pintura para fachada', 'priority' => 'low', 'needed_by' => $day(15),
            'items' => [['description' => 'Pintura vinílica blanca 19 L', 'quantity' => 12, 'unit' => 'cubeta', 'estimated_unit_price' => 1350]],
        ]);
        $pintura->transitionTo(RequestStatus::Rejected, $approver, 'Hay 8 cubetas en almacén, solicita solo la diferencia.');
    }

    /** @param  list<string>  $roles */
    private function user(Company $company, string $name, string $email, array $roles, Department $department): User
    {
        return User::factory()->memberOf($company, $roles, $department->id)->create([
            'name' => $name,
            'email' => $email,
            'password' => 'password',
        ]);
    }
}
