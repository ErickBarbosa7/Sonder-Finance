<?php

namespace App\Domain\Suppliers\Notifications;

use App\Domain\Companies\Models\Company;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Spec 010 · CA-1: invitation email with a password-setup link (never a password, RN-3). */
class SupplierOnboarded extends Notification implements ShouldQueue
{
    use Queueable;

    /** The mail goes through the queue so the request does not wait for SMTP; in-app stays immediate. */
    public function viaConnections(): array
    {
        return ['database' => 'sync'];
    }

    /** @param  array{path: string, folio: string, title: string}|null  $rfq  012 · CA-9: invitación que lleva directo a cotizar. */
    public function __construct(public Company $company, public string $token, public ?array $rfq = null) {}

    /** @return list<string> */
    public function via(User $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(User $notifiable): MailMessage
    {
        $url = config('app.suppliers_url').'/restablecer?'.http_build_query([
            'token' => $this->token,
            'email' => $notifiable->email,
            'invite' => 1,
            ...($this->rfq ? ['volver' => $this->rfq['path']] : []),
        ]);

        if ($this->rfq) {
            return (new MailMessage)
                ->subject("{$this->company->name} te solicita una cotización ({$this->rfq['folio']})")
                ->greeting("Hola, {$notifiable->name}")
                ->line("{$this->company->name} quiere cotizar: {$this->rfq['title']}.")
                ->line('Para responder, primero crea tu contraseña de Sonder. Al terminar entrarás directo a la solicitud.')
                ->action('Crear mi contraseña y cotizar', $url)
                ->line('El enlace vence en 60 minutos. Si vence, usa "¿Olvidaste tu contraseña?" para recibir otro.');
        }

        return (new MailMessage)
            ->subject("{$this->company->name} te invitó a cotizar en Sonder")
            ->greeting("Hola, {$notifiable->name}")
            ->line("{$this->company->name} te agregó como proveedor en Sonder. Ahí recibirás sus solicitudes de cotización y órdenes de compra.")
            ->line('Ya capturamos los datos de tu empresa; puedes revisarlos al entrar.')
            ->action('Crear mi contraseña', $url)
            ->line('El enlace vence en 60 minutos. Si vence, usa "¿Olvidaste tu contraseña?" para recibir otro.');
    }
}
