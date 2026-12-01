<?php

namespace App\Domain\Sourcing\Notifications;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Correo simple de abastecimiento (RFQ recibida, cotización recibida, resultado). */
class SourcingMail extends Notification
{
    use Queueable;

    /** @param  list<string>  $lines */
    public function __construct(
        public readonly string $kind,
        private string $subject,
        private array $lines,
        private string $actionText,
        private string $url,
    ) {}

    /** @return list<string> */
    public function via(User $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(User $notifiable): MailMessage
    {
        $mail = (new MailMessage)->subject($this->subject)->greeting("Hola, {$notifiable->name}");
        foreach ($this->lines as $line) {
            $mail->line($line);
        }

        return $mail->action($this->actionText, $this->url);
    }
}
