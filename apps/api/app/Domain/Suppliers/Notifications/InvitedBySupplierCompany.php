<?php

namespace App\Domain\Suppliers\Notifications;

use App\Domain\Companies\Models\Company;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class InvitedBySupplierCompany extends Notification
{
    use Queueable;

    public function __construct(private Company $company) {}

    /** @return list<string> */
    public function via(User $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(User $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject("{$this->company->name} quiere trabajar contigo en Sonder")
            ->greeting("Hola, {$notifiable->name}")
            ->line("{$this->company->name} te invitó a ser su proveedor. Al aceptar podrás recibir sus solicitudes de cotización.")
            ->action('Ver invitación', config('app.suppliers_url').'/invitaciones');
    }
}
