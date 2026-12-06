<?php

namespace App\Domain\Suppliers\Notifications;

use App\Domain\Suppliers\Models\Supplier;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Spec 023 · CA-1: correo para que una persona del equipo cree su contraseña. */
class SupplierMemberInvited extends Notification implements ShouldQueue
{
    use Queueable;

    /** The mail goes through the queue so the request does not wait for SMTP; in-app stays immediate. */
    public function viaConnections(): array
    {
        return ['database' => 'sync'];
    }

    public function __construct(public Supplier $supplier, public string $invitedBy, public string $token) {}

    /** @return list<string> */
    public function via(User $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(User $notifiable): MailMessage
    {
        $url = config('app.suppliers_url').'/restablecer?'.http_build_query([
            'token' => $this->token, 'email' => $notifiable->email, 'invite' => 1,
        ]);

        return (new MailMessage)
            ->subject("{$this->invitedBy} te invitó al equipo de {$this->supplier->name} en Sonder")
            ->greeting("Hola, {$notifiable->name}")
            ->line("{$this->invitedBy} te agregó al equipo de {$this->supplier->name}. Ahí verás las solicitudes de cotización y las órdenes de compra de sus clientes.")
            ->action('Crear mi contraseña', $url)
            ->line('El enlace vence en 60 minutos. Si vence, usa "¿Olvidaste tu contraseña?" para recibir otro.');
    }
}
