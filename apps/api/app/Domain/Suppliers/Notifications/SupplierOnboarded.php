<?php

namespace App\Domain\Suppliers\Notifications;

use App\Domain\Companies\Models\Company;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Spec 010 · CA-1: invitation email with a password-setup link (never a password, RN-3). */
class SupplierOnboarded extends Notification
{
    use Queueable;

    public function __construct(public Company $company, public string $token) {}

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
        ]);

        return (new MailMessage)
            ->subject("{$this->company->name} te invitó a cotizar en Sonder")
            ->greeting("Hola, {$notifiable->name}")
            ->line("{$this->company->name} te agregó como proveedor en Sonder. Ahí recibirás sus solicitudes de cotización y órdenes de compra.")
            ->line('Ya capturamos los datos de tu empresa; puedes revisarlos al entrar.')
            ->action('Crear mi contraseña', $url)
            ->line('El enlace vence en 60 minutos. Si vence, usa "¿Olvidaste tu contraseña?" para recibir otro.');
    }
}
