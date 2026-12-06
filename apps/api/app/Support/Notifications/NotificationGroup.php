<?php

namespace App\Support\Notifications;

/** Spec 048 · RN-1: qué avisos piden una acción de la persona y cuáles solo informan. */
enum NotificationGroup: string
{
    case Action = 'action';
    case Info = 'info';

    /**
     * Tipos (`kind`) que requieren acción. Cualquier otro es informativo.
     *
     * @var list<string>
     */
    private const ACTION_KINDS = [
        'request_submitted',     // admin: aprobar o rechazar
        'quotation_received',    // comprador: revisar y comparar
        'connection_requested', // empresa: aceptar o rechazar
        'order_issued',         // proveedor: aceptar la orden
        'rfq_received',         // proveedor: cotizar
        'supplier_invited',     // proveedor: responder la invitación
    ];

    /** @return list<string> */
    public static function actionKinds(): array
    {
        return self::ACTION_KINDS;
    }

    public static function forKind(string $kind): self
    {
        return in_array($kind, self::ACTION_KINDS, true) ? self::Action : self::Info;
    }
}
