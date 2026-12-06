<?php

namespace Database\Seeders;

/**
 * Datos fijos del seeder de demostración (spec 050).
 * Sin azar ni faker: los mismos títulos, montos y fechas relativas en cada corrida.
 */
final class ShowcaseData
{
    public const PASSWORD = 'SonderDemo2026!';

    public const COMPANIES = [
        'construction' => [
            'name' => 'Constructora del Bajío',
            'legal_name' => 'Constructora del Bajío S.A. de C.V.',
            'rfc' => 'CBA150312AB1',
            'address' => 'Blvd. Adolfo López Mateos 1200, León, Gto.',
            'city' => 'León',
            'phone' => '4771234567',
            'directory_visible' => true,
            'directory_description' => 'Construcción residencial y comercial en el Bajío. Compramos materiales, herramienta y servicios de obra.',
            'directory_categories' => ['construction', 'hardware', 'services'],
        ],
        'hotel' => [
            'name' => 'Hotel Sierra Azul',
            'legal_name' => 'Hotelera Sierra Azul S.A. de C.V.',
            'rfc' => 'HSA180101XY2',
            'address' => 'Av. Juárez 300, Guanajuato, Gto.',
            'city' => 'Guanajuato',
            'phone' => '4737321000',
            'directory_visible' => true,
            'directory_description' => 'Hotel boutique en el centro de Guanajuato. Compramos blancos, amenidades, alimentos y servicios.',
            'directory_categories' => ['cleaning', 'food', 'furniture', 'services'],
        ],
    ];

    /** @var array<string, list<string>> */
    public const DEPARTMENTS = [
        'construction' => ['Construcción', 'Administración', 'Mantenimiento'],
        'hotel' => ['Gerencia', 'Ama de llaves', 'Alimentos y bebidas'],
    ];

    /** @var list<array{company: string, name: string, email: string, role: string, department: string}> */
    public const MEMBERS = [
        ['company' => 'construction', 'name' => 'Mariana Solís', 'email' => 'admin@demo.sonder.mx', 'role' => 'admin', 'department' => 'Administración'],
        ['company' => 'construction', 'name' => 'Héctor Lara', 'email' => 'compras@demo.sonder.mx', 'role' => 'buyer', 'department' => 'Administración'],
        ['company' => 'construction', 'name' => 'Paola Cruz', 'email' => 'solicita@demo.sonder.mx', 'role' => 'requester', 'department' => 'Construcción'],
        ['company' => 'hotel', 'name' => 'Ana Torres', 'email' => 'admin.hotel@demo.sonder.mx', 'role' => 'admin', 'department' => 'Gerencia'],
        ['company' => 'hotel', 'name' => 'Carlos Vega', 'email' => 'compras.hotel@demo.sonder.mx', 'role' => 'buyer', 'department' => 'Gerencia'],
        ['company' => 'hotel', 'name' => 'Rosa Medina', 'email' => 'recepcion@demo.sonder.mx', 'role' => 'requester', 'department' => 'Ama de llaves'],
    ];

    /**
     * @var array<string, array<string, mixed>>
     */
    public const SUPPLIERS = [
        'aceros' => [
            'name' => 'Aceros del Centro',
            'legal_name' => 'Aceros del Centro S.A. de C.V.',
            'rfc' => 'ACE150312AB1',
            'email' => 'proveedor@demo.sonder.mx',
            'phone' => '4771122334',
            'city' => 'León',
            'address' => 'Blvd. Aeropuerto 245, León, Gto.',
            'categories' => ['construction', 'hardware'],
            'description' => 'Acero, varilla, malla y material estructural para obra.',
            'has_portal' => true,
            'onboarded_by' => null,
            'user' => ['name' => 'Pedro Ruiz', 'email' => 'proveedor@demo.sonder.mx'],
        ],
        'cementos' => [
            'name' => 'Cementos y Agregados León',
            'legal_name' => 'Cementos y Agregados León S.A. de C.V.',
            'rfc' => 'CAL120505XY3',
            'email' => 'ventas@demo.sonder.mx',
            'phone' => '4771188990',
            'city' => 'León',
            'address' => 'Carretera Silao-León km 8, León, Gto.',
            'categories' => ['construction'],
            'description' => 'Cemento, grava, arena y agregados con entrega en obra.',
            'has_portal' => true,
            'onboarded_by' => null,
            'user' => ['name' => 'Sofía Herrera', 'email' => 'ventas@demo.sonder.mx'],
        ],
        'seguridad' => [
            'name' => 'Seguridad Industrial Bajío',
            'legal_name' => 'Seguridad Industrial Bajío S.A. de C.V.',
            'rfc' => 'SIB180901QW2',
            'email' => 'contacto@seguridad.demo.sonder.mx',
            'phone' => '4621456789',
            'city' => 'Irapuato',
            'address' => 'Av. Insurgentes 610, Irapuato, Gto.',
            'categories' => ['safety'],
            'description' => 'Equipo de protección personal y señalización industrial.',
            'has_portal' => false,
            'onboarded_by' => 'construction',
            'user' => null,
        ],
        'ferreteria' => [
            'name' => 'Ferretería La Tuerca',
            'legal_name' => 'Ferretería La Tuerca S.A. de C.V.',
            'rfc' => 'FLT110210ZZ9',
            'email' => 'contacto@ferreteria.demo.sonder.mx',
            'phone' => '4727334455',
            'city' => 'Silao',
            'address' => 'Calle Juárez 88, Silao, Gto.',
            'categories' => ['hardware', 'electrical', 'plumbing'],
            'description' => 'Ferretería general, material eléctrico y plomería.',
            'has_portal' => true,
            'onboarded_by' => 'construction',
            'user' => null,
        ],
        'lux' => [
            'name' => 'Papelería Lux',
            'legal_name' => 'Papelería Lux S.A. de C.V.',
            'rfc' => 'PLU200101AA1',
            'email' => 'lux@demo.sonder.mx',
            'phone' => '4737355566',
            'city' => 'Guanajuato',
            'address' => 'Calle Positos 45, Guanajuato, Gto.',
            'categories' => ['office'],
            'description' => 'Papelería, impresión y artículos de oficina.',
            'has_portal' => true,
            'onboarded_by' => null,
            'user' => ['name' => 'Jorge Lux', 'email' => 'lux@demo.sonder.mx'],
        ],
        'blancos' => [
            'name' => 'Blancos del Centro',
            'legal_name' => 'Blancos del Centro S.A. de C.V.',
            'rfc' => 'BDC160404TT1',
            'email' => 'blancos@demo.sonder.mx',
            'phone' => '4771667788',
            'city' => 'León',
            'address' => 'Blvd. Hermanos Aldama 320, León, Gto.',
            'categories' => ['cleaning', 'services'],
            'description' => 'Blancos, toallas y textiles para hoteles y restaurantes.',
            'has_portal' => true,
            'onboarded_by' => null,
            'user' => ['name' => 'Marta Gil', 'email' => 'blancos@demo.sonder.mx'],
        ],
        'amenidades' => [
            'name' => 'Amenidades Premium',
            'legal_name' => 'Amenidades Premium S.A. de C.V.',
            'rfc' => 'APR190707AM2',
            'email' => 'amenidades@demo.sonder.mx',
            'phone' => '4423112233',
            'city' => 'Querétaro',
            'address' => 'Av. Constituyentes 120, Querétaro, Qro.',
            'categories' => ['cleaning', 'food'],
            'description' => 'Amenidades, kits de baño y artículos de cortesía para hoteles.',
            'has_portal' => true,
            'onboarded_by' => null,
            'user' => ['name' => 'Iván Soto', 'email' => 'amenidades@demo.sonder.mx'],
        ],
        'lavanderia' => [
            'name' => 'Lavandería Don Pepe',
            'legal_name' => 'José Pérez Luna',
            'rfc' => 'PELJ700101AB1',
            'email' => 'contacto@lavanderia.demo.sonder.mx',
            'phone' => '4737337788',
            'city' => 'Guanajuato',
            'address' => 'Calle Pardo 12, Guanajuato, Gto.',
            'categories' => ['services', 'cleaning'],
            'description' => 'Lavado, planchado y entrega de blancos para hotelería.',
            'has_portal' => false,
            'onboarded_by' => 'hotel',
            'user' => null,
        ],
    ];

    /** @var list<array{company: string, supplier: string, status: string, invited_by: string, responded: bool}> */
    public const LINKS = [
        ['company' => 'construction', 'supplier' => 'aceros', 'status' => 'active', 'invited_by' => 'compras@demo.sonder.mx', 'responded' => true],
        ['company' => 'construction', 'supplier' => 'cementos', 'status' => 'active', 'invited_by' => 'compras@demo.sonder.mx', 'responded' => true],
        ['company' => 'construction', 'supplier' => 'seguridad', 'status' => 'active', 'invited_by' => 'compras@demo.sonder.mx', 'responded' => true],
        ['company' => 'construction', 'supplier' => 'ferreteria', 'status' => 'invited', 'invited_by' => 'compras@demo.sonder.mx', 'responded' => false],
        ['company' => 'construction', 'supplier' => 'lux', 'status' => 'active', 'invited_by' => 'compras@demo.sonder.mx', 'responded' => true],
        ['company' => 'hotel', 'supplier' => 'blancos', 'status' => 'active', 'invited_by' => 'compras.hotel@demo.sonder.mx', 'responded' => true],
        ['company' => 'hotel', 'supplier' => 'amenidades', 'status' => 'active', 'invited_by' => 'compras.hotel@demo.sonder.mx', 'responded' => true],
        ['company' => 'hotel', 'supplier' => 'lavanderia', 'status' => 'active', 'invited_by' => 'compras.hotel@demo.sonder.mx', 'responded' => true],
        ['company' => 'hotel', 'supplier' => 'lux', 'status' => 'active', 'invited_by' => 'compras.hotel@demo.sonder.mx', 'responded' => true],
    ];

    /** @var list<array{profile: string, email: string, context: string, role: string}> */
    public const ACCOUNTS = [
        ['profile' => 'Empresa', 'email' => 'admin@demo.sonder.mx', 'context' => 'Constructora del Bajío', 'role' => 'admin'],
        ['profile' => 'Empresa', 'email' => 'compras@demo.sonder.mx', 'context' => 'Constructora del Bajío', 'role' => 'buyer'],
        ['profile' => 'Solicitante', 'email' => 'solicita@demo.sonder.mx', 'context' => 'Constructora del Bajío', 'role' => 'requester'],
        ['profile' => 'Empresa', 'email' => 'admin.hotel@demo.sonder.mx', 'context' => 'Hotel Sierra Azul', 'role' => 'admin'],
        ['profile' => 'Empresa', 'email' => 'compras.hotel@demo.sonder.mx', 'context' => 'Hotel Sierra Azul', 'role' => 'buyer'],
        ['profile' => 'Solicitante', 'email' => 'recepcion@demo.sonder.mx', 'context' => 'Hotel Sierra Azul', 'role' => 'requester'],
        ['profile' => 'Proveedor', 'email' => 'proveedor@demo.sonder.mx', 'context' => 'Aceros del Centro', 'role' => 'Proveedor'],
        ['profile' => 'Proveedor', 'email' => 'ventas@demo.sonder.mx', 'context' => 'Cementos y Agregados León', 'role' => 'Proveedor'],
        ['profile' => 'Proveedor', 'email' => 'blancos@demo.sonder.mx', 'context' => 'Blancos del Centro', 'role' => 'Proveedor'],
        ['profile' => 'Proveedor', 'email' => 'amenidades@demo.sonder.mx', 'context' => 'Amenidades Premium', 'role' => 'Proveedor'],
        ['profile' => 'Proveedor', 'email' => 'lux@demo.sonder.mx', 'context' => 'Papelería Lux', 'role' => 'Proveedor'],
    ];

    /**
     * Cada solicitud declara su flujo: pendiente, aprobada, rechazada, cancelada,
     * RFQ abierta, compra directa o RFQ adjudicada.
     *
     * @var array<string, list<array<string, mixed>>>
     */
    public const REQUESTS = [
        'construction' => [
            [
                'title' => 'Cemento y varilla para losa nivel 2',
                'priority' => 'high',
                'needed_in_days' => 5,
                'justification' => 'Colado programado para el lunes; no hay existencia en almacén.',
                'items' => [
                    ['description' => 'Cemento gris 50 kg', 'quantity' => 100, 'unit' => 'saco', 'estimated_unit_price' => 220],
                    ['description' => 'Varilla corrugada 3/8"', 'quantity' => 80, 'unit' => 'pieza', 'estimated_unit_price' => 145],
                ],
                'flow' => 'rfq_open',
                'rfq' => [
                    'due_in_days' => 2,
                    'notes' => 'Entrega en obra: Blvd. Campestre 2050, León. Incluir flete.',
                    'quotes' => [
                        ['supplier' => 'aceros', 'via' => 'portal', 'delivery_days' => 4, 'payment_terms' => 'Crédito 30 días', 'tax_rate' => 16, 'prices' => [205, 132], 'notes' => null],
                        ['supplier' => 'cementos', 'via' => 'capture', 'source' => 'phone', 'delivery_days' => 2, 'payment_terms' => 'Contado contra entrega', 'tax_rate' => 16, 'prices' => [209, 152], 'notes' => 'Flete incluido.'],
                    ],
                ],
            ],
            [
                'title' => 'Equipo de protección personal',
                'priority' => 'urgent',
                'needed_in_days' => 2,
                'justification' => 'Ingresan 6 trabajadores nuevos a la obra.',
                'items' => [
                    ['description' => 'Casco de seguridad', 'quantity' => 6, 'unit' => 'pieza', 'estimated_unit_price' => 180],
                    ['description' => 'Chaleco reflejante', 'quantity' => 6, 'unit' => 'pieza', 'estimated_unit_price' => 95],
                    ['description' => 'Botas con casquillo', 'quantity' => 6, 'unit' => 'par', 'estimated_unit_price' => 650],
                ],
                'flow' => 'approved',
            ],
            [
                'title' => 'Renta de revolvedora',
                'priority' => 'normal',
                'needed_in_days' => 10,
                'justification' => 'Se requiere para el colado de la próxima semana.',
                'items' => [
                    ['description' => 'Revolvedora 1 saco (renta semanal)', 'quantity' => 2, 'unit' => 'servicio', 'estimated_unit_price' => 1800],
                ],
                'flow' => 'pending',
            ],
            [
                'title' => 'Pintura para fachada',
                'priority' => 'low',
                'needed_in_days' => 15,
                'items' => [
                    ['description' => 'Pintura vinílica blanca 19 L', 'quantity' => 12, 'unit' => 'cubeta', 'estimated_unit_price' => 1350],
                ],
                'flow' => 'rejected',
                'reason' => 'Hay 8 cubetas en almacén; solicita solo la diferencia.',
            ],
            [
                'title' => 'Malla electrosoldada para firme',
                'priority' => 'normal',
                'needed_in_days' => 8,
                'items' => [
                    ['description' => 'Malla 6x6-10/10 rollo', 'quantity' => 4, 'unit' => 'rollo', 'estimated_unit_price' => 2100],
                ],
                'flow' => 'direct',
                'order' => [
                    'supplier' => 'aceros',
                    'prices' => [2050],
                    'tax_rate' => 16,
                    'delivery_days' => 3,
                    'payment_terms' => 'Crédito 30 días',
                    'advance' => [],
                    'receipt' => null,
                ],
            ],
            [
                'title' => 'Alambre y clavos para cimbra',
                'priority' => 'normal',
                'needed_in_days' => 6,
                'items' => [
                    ['description' => 'Alambre recocido calibre 16', 'quantity' => 50, 'unit' => 'kg', 'estimated_unit_price' => 38],
                    ['description' => 'Clavo para madera 2.5"', 'quantity' => 25, 'unit' => 'kg', 'estimated_unit_price' => 42],
                ],
                'flow' => 'direct',
                'order' => [
                    'supplier' => 'aceros',
                    'prices' => [36, 40],
                    'tax_rate' => 16,
                    'delivery_days' => 2,
                    'payment_terms' => 'Contado contra entrega',
                    'advance' => ['accepted', 'in_progress', 'delivered'],
                    'receipt' => [['index' => 0, 'quantity' => 50], ['index' => 1, 'quantity' => 25]],
                    'receipt_notes' => 'Llegó completo.',
                ],
            ],
            [
                'title' => 'Block y grava para castillo',
                'priority' => 'normal',
                'needed_in_days' => 9,
                'items' => [
                    ['description' => 'Block de concreto 15x20x40', 'quantity' => 200, 'unit' => 'pieza', 'estimated_unit_price' => 18],
                    ['description' => 'Grava 3/4" (metro cúbico)', 'quantity' => 6, 'unit' => 'm3', 'estimated_unit_price' => 450],
                ],
                'flow' => 'direct',
                'order' => [
                    'supplier' => 'cementos',
                    'prices' => [17, 430],
                    'tax_rate' => 16,
                    'delivery_days' => 4,
                    'payment_terms' => 'Crédito 15 días',
                    'advance' => ['accepted', 'in_progress'],
                    'receipt' => [['index' => 0, 'quantity' => 200], ['index' => 1, 'quantity' => 4]],
                    'receipt_notes' => 'Faltan 2 m3 de grava; llegan mañana.',
                ],
            ],
        ],
        'hotel' => [
            [
                'title' => 'Renta de salón para evento',
                'priority' => 'low',
                'needed_in_days' => 20,
                'items' => [
                    ['description' => 'Renta de salón para evento corporativo (día)', 'quantity' => 1, 'unit' => 'servicio', 'estimated_unit_price' => 12000],
                ],
                'flow' => 'cancelled',
                'reason' => 'El evento se movió a otra sede; se cancela la renta.',
            ],
            [
                'title' => 'Toallas y sábanas para temporada alta',
                'priority' => 'high',
                'needed_in_days' => 12,
                'justification' => 'Ocupación al 95% en diciembre; reponer blancos desgastados.',
                'items' => [
                    ['description' => 'Toalla de baño 100% algodón 70x140', 'quantity' => 120, 'unit' => 'pieza', 'estimated_unit_price' => 185],
                    ['description' => 'Juego de sábanas matrimonial 200 hilos', 'quantity' => 60, 'unit' => 'juego', 'estimated_unit_price' => 420],
                ],
                'flow' => 'rfq_open',
                'rfq' => [
                    'due_in_days' => 3,
                    'notes' => 'Entregar en almacén del hotel, puerta de servicio.',
                    'quotes' => [
                        ['supplier' => 'blancos', 'via' => 'portal', 'delivery_days' => 8, 'payment_terms' => 'Crédito 30 días', 'tax_rate' => 16, 'prices' => [172, 398], 'notes' => null],
                        ['supplier' => 'amenidades', 'via' => 'capture', 'source' => 'email', 'delivery_days' => 5, 'payment_terms' => '50% anticipo, 50% contra entrega', 'tax_rate' => 16, 'prices' => [205, 455], 'notes' => null],
                        ['supplier' => 'lavanderia', 'via' => 'capture', 'source' => 'phone', 'delivery_days' => 3, 'payment_terms' => 'Contado contra entrega', 'tax_rate' => 16, 'prices' => [189, 405], 'notes' => 'Lavado y entrega incluidos.'],
                    ],
                ],
            ],
            [
                'title' => 'Papelería para recepción',
                'priority' => 'low',
                'needed_in_days' => 4,
                'items' => [
                    ['description' => 'Hojas de registro de huésped (block)', 'quantity' => 20, 'unit' => 'block', 'estimated_unit_price' => 65],
                ],
                'flow' => 'direct',
                'order' => [
                    'supplier' => 'lux',
                    'prices' => [60],
                    'tax_rate' => 16,
                    'delivery_days' => 1,
                    'payment_terms' => 'Contado',
                    'advance' => ['accepted', 'in_progress', 'delivered'],
                    'receipt' => null,
                ],
            ],
            [
                'title' => 'Amenidades para habitaciones',
                'priority' => 'normal',
                'needed_in_days' => 7,
                'items' => [
                    ['description' => 'Kit de amenidades (shampoo, jabón, crema)', 'quantity' => 500, 'unit' => 'kit', 'estimated_unit_price' => 28],
                    ['description' => 'Pantuflas desechables', 'quantity' => 300, 'unit' => 'par', 'estimated_unit_price' => 15],
                ],
                'flow' => 'direct',
                'order' => [
                    'supplier' => 'amenidades',
                    'prices' => [26, 14],
                    'tax_rate' => 16,
                    'delivery_days' => 5,
                    'payment_terms' => 'Crédito 30 días',
                    'advance' => ['accepted', 'in_progress', 'delivered'],
                    'receipt' => [['index' => 0, 'quantity' => 500], ['index' => 1, 'quantity' => 300]],
                    'receipt_notes' => 'Llegó completo.',
                ],
            ],
            [
                'title' => 'Mantenimiento de alberca',
                'priority' => 'normal',
                'needed_in_days' => 10,
                'items' => [
                    ['description' => 'Mantenimiento de alberca (mes)', 'quantity' => 1, 'unit' => 'servicio', 'estimated_unit_price' => 8500],
                ],
                'flow' => 'rfq_awarded',
                'rfq' => [
                    'due_in_days' => 1,
                    'notes' => 'Incluye limpieza semanal y productos.',
                    'quotes' => [
                        ['supplier' => 'amenidades', 'via' => 'portal', 'delivery_days' => 5, 'payment_terms' => 'Contado', 'tax_rate' => 16, 'prices' => [8200], 'notes' => null],
                        ['supplier' => 'blancos', 'via' => 'portal', 'delivery_days' => 7, 'payment_terms' => 'Crédito 15 días', 'tax_rate' => 16, 'prices' => [7900], 'notes' => null],
                    ],
                    'award_to' => 'blancos',
                    'award_reason' => 'Mejor precio y ya conocemos su servicio.',
                ],
                'order' => [
                    'supplier' => 'blancos',
                    'advance' => ['accepted'],
                    'receipt' => null,
                ],
            ],
        ],
    ];

    /** @return list<string> */
    public static function emails(): array
    {
        $emails = array_column(self::MEMBERS, 'email');

        foreach (self::SUPPLIERS as $supplier) {
            if (($supplier['user']['email'] ?? null) !== null) {
                $emails[] = $supplier['user']['email'];
            }
        }

        return array_values(array_unique($emails));
    }

    /** @return list<string> */
    public static function companyRfcs(): array
    {
        return array_column(self::COMPANIES, 'rfc');
    }

    /** @return list<string> */
    public static function supplierRfcs(): array
    {
        return array_column(self::SUPPLIERS, 'rfc');
    }
}
