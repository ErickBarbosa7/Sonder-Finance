import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { LucideEye, LucideEyeOff, LucideX } from '@lucide/angular';
import { firstValueFrom } from 'rxjs';
import { environment } from '../environments/environment';
import { handoffUrl } from './login';

interface LoginResponse {
  token: string;
  user: { type: string };
}

/** Modal de inicio de sesión reutilizable desde la landing (spec 025 · CA-5). */
@Component({
  selector: 'app-login-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, LucideEye, LucideEyeOff, LucideX],
  template: `
    <dialog
      #dialog
      class="m-auto w-full max-w-md rounded-2xl p-0"
      style="background: var(--as-card); border: 1px solid var(--as-border); box-shadow: var(--as-shadow);"
      (click)="onBackdropClick($event)"
      (close)="app.set(null)"
    >
      <div class="p-8">
        <div class="mb-6 flex items-start justify-between">
          <div>
            <p class="text-xs font-medium uppercase tracking-[0.16em]" style="color: var(--as-accent);">
              {{ appLabel() }}
            </p>
            <h2
              class="mt-1 font-bold"
              style="color: var(--as-text); font-size: 1.5rem; letter-spacing: -0.03em; line-height: 1.15;"
            >Inicia sesión</h2>
          </div>
          <button
            type="button"
            (click)="app.set(null)"
            aria-label="Cerrar"
            class="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg transition-colors"
            style="color: var(--as-text-secondary); border: 1px solid var(--as-border);"
          >
            <svg lucideX size="15"></svg>
          </button>
        </div>

        @if (error()) {
          <p
            class="mb-5 rounded-xl px-4 py-3 text-sm"
            style="border: 1px solid rgba(180,50,50,.22); background: rgba(180,50,50,.06); color: var(--as-text);"
            role="alert"
          >{{ error() }}</p>
        }

        <form (ngSubmit)="submit()" class="space-y-4" novalidate>
          <div>
            <label for="modal-email" class="mb-1.5 block text-sm font-medium" style="color: var(--as-text);">
              Correo electrónico
            </label>
            <input
              id="modal-email" name="email" type="email" autocomplete="email"
              [(ngModel)]="email" placeholder="nombre@empresa.com"
              class="sd-input block h-11 w-full px-3.5 text-[15px] transition-all"
              style="background: var(--as-surface); border: 1px solid var(--as-border-strong); border-radius: 8px; color: var(--as-text);"
            />
          </div>
          <div>
            <label for="modal-password" class="mb-1.5 block text-sm font-medium" style="color: var(--as-text);">
              Contraseña
            </label>
            <div class="relative">
              <input
                id="modal-password" name="password" [type]="show() ? 'text' : 'password'"
                autocomplete="current-password" [(ngModel)]="password"
                class="sd-input block h-11 w-full px-3.5 pr-11 text-[15px] transition-all"
                style="background: var(--as-surface); border: 1px solid var(--as-border-strong); border-radius: 8px; color: var(--as-text);"
              />
              <button
                type="button"
                (click)="show.set(!show())"
                [attr.aria-label]="show() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                class="absolute inset-y-0 right-0 grid w-11 place-items-center transition-colors"
                style="color: var(--as-text-secondary);"
              >
                @if (show()) { <svg lucideEyeOff size="16"></svg> }
                @else { <svg lucideEye size="16"></svg> }
              </button>
            </div>
          </div>
          <button
            type="submit"
            [disabled]="loading()"
            class="sd-btn-primary mt-1 inline-flex h-12 w-full items-center justify-center text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60"
            style="background: var(--as-accent); color: var(--as-accent-text); border-radius: 999px;"
          >{{ loading() ? 'Entrando…' : 'Iniciar sesión' }}</button>
        </form>

        <p class="mt-5 text-center text-sm" style="color: var(--as-text-secondary);">
          <a
            [href]="businessUrl + '/recuperar'"
            class="font-medium sd-link"
            style="color: var(--as-accent);"
          >¿Olvidaste tu contraseña?</a>
          <span class="mx-2" aria-hidden="true">·</span>
          <a
            [href]="suppliersUrl + '/registro'"
            class="font-medium sd-link"
            style="color: var(--as-accent);"
          >Proveedor nuevo</a>
        </p>
      </div>
    </dialog>
  `,
})
export class LoginModal {
  readonly app = model<'business' | 'suppliers' | null>(null);

  private readonly http = inject(HttpClient);
  private readonly dialogRef = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly businessUrl = environment.businessUrl;
  protected readonly suppliersUrl = environment.suppliersUrl;
  protected email = '';
  protected password = '';
  protected readonly show = signal(false);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly appLabel = computed(() =>
    this.app() === 'suppliers' ? 'Proveedores' : 'Empresas',
  );

  constructor() {
    effect(() => {
      const app = this.app();
      const dialog = this.dialogRef()?.nativeElement;
      if (!dialog) return;
      if (app !== null) {
        dialog.showModal();
        this.reset();
      } else if (dialog.open) {
        dialog.close();
      }
    });
  }

  protected onBackdropClick(e: MouseEvent) {
    const dialog = e.currentTarget as HTMLDialogElement;
    const rect = dialog.getBoundingClientRect();
    const outside =
      e.clientX < rect.left || e.clientX > rect.right ||
      e.clientY < rect.top || e.clientY > rect.bottom;
    if (outside) this.app.set(null);
  }

  protected async submit() {
    this.error.set(null);
    if (!this.email.trim() || !this.password) {
      this.error.set('Escribe tu correo y tu contraseña.');
      return;
    }
    this.loading.set(true);
    try {
      const res = await firstValueFrom(
        this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, {
          email: this.email.trim(),
          password: this.password,
          client: 'web',
        }),
      );
      const target = res.user.type === 'supplier' ? 'suppliers' : 'business';
      const base = target === 'suppliers' ? this.suppliersUrl : this.businessUrl;
      window.location.replace(handoffUrl(base, res.token, '/'));
    } catch (e) {
      const msg =
        e instanceof HttpErrorResponse ? (e.error?.errors?.email?.[0] ?? e.error?.message) : null;
      this.error.set(msg ?? 'No pudimos iniciar sesión. Revisa tu conexión e inténtalo de nuevo.');
      this.loading.set(false);
    }
  }

  private reset() {
    this.email = '';
    this.password = '';
    this.show.set(false);
    this.loading.set(false);
    this.error.set(null);
  }
}
