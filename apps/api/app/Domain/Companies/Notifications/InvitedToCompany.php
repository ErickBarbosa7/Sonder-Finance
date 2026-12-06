<?php

namespace App\Domain\Companies\Notifications;

use App\Domain\Companies\Models\Company;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class InvitedToCompany extends Notification implements ShouldQueue
{
    use Queueable;

    /** The mail goes through the queue so the request does not wait for SMTP; in-app stays immediate. */
    public function viaConnections(): array
    {
        return ['database' => 'sync'];
    }

    public function __construct(private Company $company, private string $token) {}

    /** @return list<string> */
    public function via(User $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(User $notifiable): MailMessage
    {
        $url = config('app.frontend_url').'/restablecer?'.http_build_query([
            'token' => $this->token,
            'email' => $notifiable->email,
            'invite' => 1,
        ]);

        return (new MailMessage)
            ->subject("Te invitaron a {$this->company->name} en Sonder")
            ->greeting("Hola, {$notifiable->name}")
            ->line("{$this->company->name} te dio acceso a Sonder para gestionar compras.")
            ->action('Crear mi contraseña', $url)
            ->line('El enlace vence en 60 minutos.');
    }
}
