<?php

namespace App\Support\Notifications;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Notificación in-app (spec 007) con correo opcional (RN-1, RN-2).
 * `app` + `path` dicen a qué pantalla navegar al tocarla.
 */
class AppNotification extends Notification implements ShouldQueue
{
    use Queueable;

    /** The mail goes through the queue so the request does not wait for SMTP; in-app stays immediate. */
    public function viaConnections(): array
    {
        return ['database' => 'sync'];
    }

    public const BUSINESS = 'business';

    public const SUPPLIERS = 'suppliers';

    /** @param  list<string>  $lines */
    public function __construct(
        public readonly string $kind,
        public readonly string $title,
        private array $lines,
        public readonly string $app,
        public readonly string $path,
        public readonly ?int $companyId,
        private ?string $mailAction = null,
    ) {}

    /** Con texto de botón también se envía correo. */
    public function withMail(string $actionText): static
    {
        $this->mailAction = $actionText;

        return $this;
    }

    /** @return list<string> */
    public function via(User $notifiable): array
    {
        return $this->mailAction ? ['database', 'mail'] : ['database'];
    }

    /** @return array<string, mixed> */
    public function toArray(User $notifiable): array
    {
        return [
            'kind' => $this->kind,
            'title' => $this->title,
            'body' => implode(' ', $this->lines),
            'app' => $this->app,
            'path' => $this->path,
            'company_id' => $this->companyId,
        ];
    }

    public function databaseType(User $notifiable): string
    {
        return $this->kind;
    }

    public function toMail(User $notifiable): MailMessage
    {
        $mail = (new MailMessage)->subject($this->title)->greeting("Hola, {$notifiable->name}");
        foreach ($this->lines as $line) {
            $mail->line($line);
        }
        $base = $this->app === self::SUPPLIERS ? config('app.suppliers_url') : config('app.frontend_url');

        return $mail->action((string) $this->mailAction, $base.$this->path);
    }
}
