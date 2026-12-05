<?php

/*
 * Spec 042 · RN-2: menu sections per panel. Keep in sync with the web nav
 * (business/src/app/core/app-layout.ts and suppliers/src/app/core/app-layout.ts).
 */
return [
    'business' => [
        '/inicio', '/solicitudes', '/aprobaciones',
        '/cotizaciones', '/ordenes', '/recepciones', '/proveedores',
        '/empresa', '/usuarios', '/departamentos', '/configuracion',
    ],
    'suppliers' => [
        '/inicio', '/rfqs', '/ordenes', '/clientes',
        '/perfil', '/equipo', '/configuracion',
    ],
];
