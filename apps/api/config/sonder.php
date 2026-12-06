<?php

return [
    'notifications' => [
        /** Días que se conserva una notificación ya leída (spec 048 · CA-6). Las sin leer no se purgan. */
        'retention_days' => (int) env('NOTIFICATION_RETENTION_DAYS', 90),
        /** Tamaño de página por defecto y tope que se acepta (spec 048 · RN-2). */
        'page_size' => (int) env('NOTIFICATION_PAGE_SIZE', 20),
        'max_page_size' => (int) env('NOTIFICATION_MAX_PAGE_SIZE', 50),
    ],
];
