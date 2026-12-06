<?php

namespace App\Notifications;

use App\Models\AccountDeletionRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Spec 040 · CA-8: avisa a soporte que alguien pidió eliminar su cuenta. */
class AccountDeletionRequested extends Notification
{
    use Queueable;

    public function __construct(private AccountDeletionRequest $deletionRequest) {}

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $request = $this->deletionRequest;

        return (new MailMessage)
            ->subject('Solicitud de eliminación de cuenta · Sonder')
            ->greeting('Nueva solicitud de baja')
            ->line("Nombre: {$request->name}")
            ->line("Correo: {$request->email}")
            ->line('Empresa: '.($request->company ?? '—'))
            ->line('Motivo: '.($request->reason ?? '—'))
            ->line("IP: {$request->ip}")
            ->line('Atiende la solicitud, elimina los datos asociados y confirma al usuario.');
    }
}
