import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { joinPersonName } from 'ui';
import { environment } from '../environments/environment';

/** Spec 040 · CA-8: solicitud pública de eliminación de cuenta (requisito de Google Play). */
@Component({
  selector: 'app-eliminar-cuenta',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink],
  host: { style: 'display: block; min-height: 100dvh; background: var(--as-bg);' },
  template: `
    <header
      class="sticky top-0 z-40 flex h-16 items-center"
      style="background: var(--as-glass); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); border-bottom: 1px solid var(--as-glass-border);"
    >
      <nav class="mx-auto flex w-full max-w-[960px] items-center justify-between px-5 lg:px-8">
        <a routerLink="/" class="font-bold" style="color: var(--as-text); letter-spacing: -0.025em;">Sonder</a>
        <a routerLink="/" class="text-sm transition-colors sd-link" style="color: var(--as-text-secondary);">Volver al inicio</a>
      </nav>
    </header>

    <main class="mx-auto max-w-[680px] px-5 py-14 lg:px-8" style="color: var(--as-text);">
      <p class="text-xs font-medium uppercase tracking-[0.18em]" style="color: var(--as-text-secondary);">Cuenta</p>
      <h1 class="mt-3 text-4xl font-bold tracking-tight lg:text-5xl">Eliminar mi cuenta de Sonder</h1>
      <p class="mt-4 text-[0.9375rem] leading-7" style="color: var(--as-text-secondary);">
        Si ya no quieres usar Sonder, dinos el correo de tu cuenta y atenderemos la baja. También puedes
        hacerlo desde la app móvil, en Perfil → Eliminar mi cuenta. Consulta qué datos borramos en la
        <a routerLink="/privacidad" class="font-medium underline" style="color: var(--as-accent);">política de privacidad</a>.
      </p>

      <h2 class="mt-8 text-xl font-semibold">Cómo solicitar la eliminación</h2>
      <ol class="mt-3 list-decimal space-y-2 pl-5 text-[0.9375rem] leading-7" style="color: var(--as-text-secondary);">
        <li>Escribe tu nombre y el correo con el que entras a Sonder.</li>
        <li>Envía la solicitud con el botón de abajo.</li>
        <li>Te contactaremos a ese correo para confirmar que eres el titular de la cuenta.</li>
        <li>Una vez confirmado, eliminamos tu cuenta y los datos asociados en un plazo máximo de 30 días naturales.</li>
      </ol>

      @if (done()) {
        <div
          class="mt-8 rounded-xl p-6"
          style="background: var(--as-card); border: 1px solid var(--as-border);"
          role="status"
        >
          <h2 class="text-lg font-semibold" style="color: var(--as-text);">Recibimos tu solicitud</h2>
          <p class="mt-2 text-sm leading-6" style="color: var(--as-text-secondary);">
            Te contactaremos al correo que indicaste para confirmar la eliminación de tu cuenta y de los
            datos asociados. Si necesitas ayuda antes, escríbenos a
            <a [href]="'mailto:' + supportEmail" class="font-medium underline" style="color: var(--as-accent);">{{ supportEmail }}</a>.
          </p>
        </div>
      } @else {
        <form class="mt-8 space-y-5" (submit)="submit($event)">
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label for="first-name" class="mb-1.5 block text-sm font-medium" style="color: var(--as-text);">Nombre</label>
              <input id="first-name" name="first_name" type="text" required maxlength="60" autocomplete="given-name"
                class="sd-input w-full px-3 py-2.5 text-sm" [(ngModel)]="model.firstName" />
            </div>
            <div>
              <label for="last-name" class="mb-1.5 block text-sm font-medium" style="color: var(--as-text);">Apellido</label>
              <input id="last-name" name="last_name" type="text" required maxlength="60" autocomplete="family-name"
                class="sd-input w-full px-3 py-2.5 text-sm" [(ngModel)]="model.lastName" />
            </div>
          </div>

          <div>
            <label for="email" class="mb-1.5 block text-sm font-medium" style="color: var(--as-text);">Correo de tu cuenta</label>
            <input id="email" name="email" type="email" required maxlength="160" autocomplete="email"
              class="sd-input w-full px-3 py-2.5 text-sm" [(ngModel)]="model.email" />
          </div>

          <div>
            <label for="company" class="mb-1.5 block text-sm font-medium" style="color: var(--as-text);">Empresa (opcional)</label>
            <input id="company" name="company" type="text" maxlength="160" autocomplete="organization"
              class="sd-input w-full px-3 py-2.5 text-sm" [(ngModel)]="model.company" />
          </div>

          <div>
            <label for="reason" class="mb-1.5 block text-sm font-medium" style="color: var(--as-text);">Motivo (opcional)</label>
            <textarea id="reason" name="reason" rows="3" maxlength="1000"
              class="sd-input w-full px-3 py-2.5 text-sm" [(ngModel)]="model.reason"></textarea>
          </div>

          @if (error()) {
            <p class="rounded-lg px-3 py-2 text-sm" role="alert"
              style="background: #fef2f2; color: #991b1b; border: 1px solid #fecaca;">{{ error() }}</p>
          }

          <button type="submit" [disabled]="sending()"
            class="sd-btn-primary inline-flex w-full items-center justify-center px-6 py-3 text-sm font-semibold disabled:opacity-60"
            style="background: var(--as-accent); color: #fff; border-radius: 999px;">
            {{ sending() ? 'Enviando…' : 'Enviar solicitud' }}
          </button>

          <p class="text-xs leading-5" style="color: var(--as-text-secondary);">
            Al enviar aceptas que te contactemos para confirmar la baja. No compartimos tus datos con terceros
            ajenos al servicio.
          </p>
        </form>
      }

      <h2 class="mt-10 text-xl font-semibold">Qué datos eliminamos</h2>
      <ul class="mt-3 list-disc space-y-1 pl-5 text-[0.9375rem] leading-7" style="color: var(--as-text-secondary);">
        <li>Tu nombre, correo electrónico, teléfono y contraseña cifrada.</li>
        <li>Tu pertenencia a empresas, departamento y roles.</li>
        <li>Tus solicitudes de compra, artículos, justificaciones, importes y su seguimiento.</li>
        <li>Tus avisos, tokens de sesión y cualquier adjunto que hayas subido.</li>
      </ul>

      <h2 class="mt-8 text-xl font-semibold">Qué datos conservamos y por cuánto tiempo</h2>
      <ul class="mt-3 list-disc space-y-1 pl-5 text-[0.9375rem] leading-7" style="color: var(--as-text-secondary);">
        <li>Registros contables, fiscales u órdenes de compra que la empresa deba conservar por ley: hasta 5 años, conforme a la legislación mexicana.</li>
        <li>El registro de tu solicitud de baja (nombre, correo, empresa, motivo, IP y fecha): hasta 2 años, para acreditar el cumplimiento.</li>
        <li>Copias de seguridad cifradas: hasta 90 días después de la eliminación; después se borran de forma segura.</li>
      </ul>
      <p class="mt-3 text-sm leading-6" style="color: var(--as-text-secondary);">
        Si tu cuenta pertenece a una empresa, algunos registros operativos pueden conservarse como parte de la
        información de la empresa; en ese caso se desvinculan de tus datos personales o se anonimizan.
      </p>
      <p class="mt-6 text-sm leading-6" style="color: var(--as-text-secondary);">
        ¿Dudas sobre el proceso? Escríbenos a
        <a [href]="'mailto:' + supportEmail" class="font-medium underline" style="color: var(--as-accent);">{{ supportEmail }}</a>.
      </p>
    </main>
  `,
})
export class EliminarCuentaPage {
  private readonly http = inject(HttpClient);
  protected readonly supportEmail = environment.supportEmail;
  protected readonly sending = signal(false);
  protected readonly done = signal(false);
  protected readonly error = signal<string | null>(null);
  protected model = { firstName: '', lastName: '', email: '', company: '', reason: '' };

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.sending()) return;
    this.error.set(null);
    const name = joinPersonName(this.model.firstName, this.model.lastName);
    if (!this.model.firstName.trim() || !this.model.lastName.trim()) {
      this.error.set('Escribe tu nombre y apellido.');
      return;
    }
    this.sending.set(true);
    const body = { name, email: this.model.email, company: this.model.company, reason: this.model.reason };

    this.http
      .post<{ message: string }>(`${environment.apiUrl}/account-deletion-requests`, body)
      .subscribe({
        next: () => {
          this.done.set(true);
          this.sending.set(false);
        },
        error: (err: HttpErrorResponse) => {
          const firstError = err.error?.errors
            ? (Object.values(err.error.errors)[0] as string[] | undefined)?.[0]
            : undefined;
          this.error.set(firstError ?? 'No pudimos enviar la solicitud. Revisa tu conexión e intenta de nuevo.');
          this.sending.set(false);
        },
      });
  }
}
