<?php

return [
    /** Spec 050: permite `sonder:demo-seed` en producción sin `--force`. No activar en operación normal. */
    'demo_seed_enabled' => (bool) env('DEMO_SEED_ENABLED', false),

    /** Spec 050 · RN-5: contraseña de las cuentas demo. Vacía = se genera una al azar en cada siembra. */
    'demo_seed_password' => env('DEMO_SEED_PASSWORD'),

    'session' => [
        /** Minutos sin usar un token antes de que venza (spec 051 · RN-1). 0 = sin límite. */
        'idle_minutes' => (int) env('SESSION_IDLE_MINUTES', 480),
        /** Días máximos de vida de un token aunque se use (spec 051 · RN-1). 0 = sin límite. */
        'max_days' => (int) env('SESSION_MAX_DAYS', 7),
    ],

    'notifications' => [
        /** Días que se conserva una notificación ya leída (spec 048 · CA-6). Las sin leer no se purgan. */
        'retention_days' => (int) env('NOTIFICATION_RETENTION_DAYS', 90),
        /** Tamaño de página por defecto y tope que se acepta (spec 048 · RN-2). */
        'page_size' => (int) env('NOTIFICATION_PAGE_SIZE', 20),
        'max_page_size' => (int) env('NOTIFICATION_MAX_PAGE_SIZE', 50),
    ],
];
