<?php

return [
    /** Spec 050: permite `sonder:demo-seed` en producción sin `--force`. No activar en operación normal. */
    'demo_seed_enabled' => (bool) env('DEMO_SEED_ENABLED', false),

    /** Spec 050 · RN-5: contraseña de las cuentas demo. Vacía = se genera una al azar en cada siembra. */
    'demo_seed_password' => env('DEMO_SEED_PASSWORD'),

    'notifications' => [
        /** Días que se conserva una notificación ya leída (spec 048 · CA-6). Las sin leer no se purgan. */
        'retention_days' => (int) env('NOTIFICATION_RETENTION_DAYS', 90),
        /** Tamaño de página por defecto y tope que se acepta (spec 048 · RN-2). */
        'page_size' => (int) env('NOTIFICATION_PAGE_SIZE', 20),
        'max_page_size' => (int) env('NOTIFICATION_MAX_PAGE_SIZE', 50),
    ],
];
