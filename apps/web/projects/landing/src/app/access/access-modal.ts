import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, model, signal, viewChild } from '@angular/core';
import { LucideX } from '@lucide/angular';
import { environment } from '../../environments/environment';
import { AccessRequest, AccessView, AccountType, TYPE_OPTIONS, footerLinks, typeLabel, viewCopy } from './access-state';
import { ForgotForm } from './forgot-form';
import { LoginForm } from './login-form';
import { ResetForm } from './reset-form';

/**
 * Modal único de acceso (spec 029): entrar, crear cuenta y recuperar contraseña en el mismo lugar.
 * Se abre con una `AccessRequest` y se cierra poniéndola en null.
 */
@Component({
  selector: 'app-access-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideX, LoginForm, ForgotForm, ResetForm],
  host: { '(document:keydown.escape)': 'close()' },
  template: `
    <dialog #dialog class="m-auto w-full max-w-md rounded-2xl p-0 max-sm:m-0 max-sm:h-dvh max-sm:max-h-dvh max-sm:max-w-none max-sm:rounded-none"
      style="background: var(--as-card); border: 1px solid var(--as-border); box-shadow: var(--as-shadow); max-height: min(92dvh, 46rem);"
      aria-labelledby="access-title" (click)="onBackdropClick($event)" (close)="request.set(null)">
      <div class="max-h-[inherit] overflow-y-auto p-6 sm:p-8">
        <div class="mb-5 flex items-start justify-between gap-3">
          <div>
            <p class="text-xs font-medium uppercase tracking-[0.16em]" style="color: var(--as-accent);">{{ label() }}</p>
            <h2 id="access-title" class="mt-1 font-bold" style="color: var(--as-text); font-size: 1.5rem; letter-spacing: -0.03em; line-height: 1.15;">{{ copy().title }}</h2>
            <p class="mt-1.5 text-sm" style="color: var(--as-text-secondary);">{{ copy().subtitle }}</p>
          </div>
          <button type="button" (click)="close()" aria-label="Cerrar" class="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg transition-colors"
            style="color: var(--as-text-secondary); border: 1px solid var(--as-border);">
            <svg lucideX size="15"></svg>
          </button>
        </div>

        @if (showTabs()) {
          <div role="tablist" aria-label="Acceso" class="mb-4 grid grid-cols-2 rounded-full p-1" style="background: var(--as-surface); border: 1px solid var(--as-border);">
            @for (t of tabs; track t.view) {
              <button type="button" role="tab" [attr.aria-selected]="view() === t.view" (click)="go(t.view)"
                class="h-9 rounded-full text-sm font-semibold transition-colors"
                [style.background]="view() === t.view ? 'var(--as-accent)' : 'transparent'"
                [style.color]="view() === t.view ? 'var(--as-accent-text)' : 'var(--as-text-secondary)'">{{ t.label }}</button>
            }
          </div>

          <fieldset class="mb-5">
            <legend class="sr-only">Tipo de cuenta</legend>
            <div class="grid gap-2">
              @for (o of typeOptions; track o.value) {
                <button type="button" (click)="type.set(o.value)" [attr.aria-pressed]="type() === o.value"
                  class="rounded-xl px-4 py-3 text-left transition-colors"
                  [style.background]="type() === o.value ? 'var(--as-accent-soft)' : 'transparent'"
                  [style.border]="type() === o.value ? '1px solid var(--as-accent)' : '1px solid var(--as-border-strong)'">
                  <span class="block text-sm font-semibold" style="color: var(--as-text);">{{ o.title }}</span>
                  <span class="mt-0.5 block text-xs" style="color: var(--as-text-secondary);">{{ o.hint }}</span>
                </button>
              }
            </div>
          </fieldset>
        }

        @switch (view()) {
          @case ('entrar') { <app-login-form [type]="type()" [volver]="request()?.volver" /> }
          @case ('recuperar') { <app-forgot-form /> }
          @case ('restablecer') {
            <app-reset-form [token]="request()?.token ?? ''" [email]="request()?.email ?? ''" [type]="type()" [volver]="request()?.volver" (signIn)="go('entrar')" />
          }
          @case ('crear') {
            <a [href]="type() === 'suppliers' ? suppliersUrl + '/registro' : '/crear-cuenta'" class="sd-link text-sm font-medium" style="color: var(--as-accent);">Continuar con el registro</a>
          }
        }

        <ul class="mt-5 space-y-2 text-center text-sm" style="color: var(--as-text-secondary);">
          @for (l of links(); track l.view) {
            <li><button type="button" (click)="go(l.view)" class="font-medium sd-link" style="color: var(--as-accent);">{{ l.label }}</button></li>
          }
        </ul>
      </div>
    </dialog>
  `,
})
export class AccessModal {
  readonly request = model<AccessRequest | null>(null);
  private readonly dialogRef = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly view = signal<AccessView>('entrar');
  protected readonly type = signal<AccountType>('business');
  protected readonly typeOptions = TYPE_OPTIONS;
  protected readonly suppliersUrl = environment.suppliersUrl;
  protected readonly tabs: { view: AccessView; label: string }[] = [
    { view: 'entrar', label: 'Iniciar sesión' },
    { view: 'crear', label: 'Crear cuenta' },
  ];
  protected readonly showTabs = computed(() => this.view() === 'entrar' || this.view() === 'crear');
  protected readonly label = computed(() => typeLabel(this.type()));
  protected readonly copy = computed(() => viewCopy(this.view(), this.type(), !!this.request()?.invite));
  protected readonly links = computed(() => footerLinks(this.view(), this.type()));

  constructor() {
    effect(() => {
      const r = this.request();
      const dialog = this.dialogRef()?.nativeElement;
      if (!dialog) return;
      if (r) {
        this.view.set(r.view);
        this.type.set(r.type);
        if (!dialog.open) dialog.showModal();
      } else if (dialog.open) {
        dialog.close();
      }
    });
  }

  protected go(view: AccessView) { this.view.set(view); }
  protected close() { if (this.request()) this.request.set(null); }

  protected onBackdropClick(e: MouseEvent) {
    const r = (e.currentTarget as HTMLDialogElement).getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) this.close();
  }
}
