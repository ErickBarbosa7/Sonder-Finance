import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, model, signal, viewChild } from '@angular/core';
import { LucideArrowRight, LucideX } from '@lucide/angular';
import { AccessRequest, AccessView, AccountType, SIGNUP_CHOICES, SIGNUP_PROMPT, TYPE_OPTIONS, footerLinks, viewCopy } from './access-state';
import { CompanySignupForm } from './company-signup-form';
import { ForgotForm } from './forgot-form';
import { LoginForm } from './login-form';
import { ResetForm } from './reset-form';
import { SupplierSignupForm } from './supplier-signup-form';

/**
 * Modal único de acceso (spec 029): entrar, crear cuenta y recuperar contraseña en el mismo lugar.
 * Se abre con una `AccessRequest` y se cierra poniéndola en null.
 */
@Component({
  selector: 'app-access-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideArrowRight, LucideX, LoginForm, ForgotForm, ResetForm, CompanySignupForm, SupplierSignupForm],
  host: { '(document:keydown.escape)': 'close()' },
  template: `
    <dialog #dialog class="m-auto max-h-[min(92dvh,48rem)] w-full rounded-2xl p-0 transition-[max-width] max-sm:m-0 max-sm:h-dvh max-sm:max-h-dvh max-sm:max-w-none max-sm:rounded-none"
      style="background: var(--as-card); border: 1px solid var(--as-border); box-shadow: var(--as-shadow); overflow: hidden;"
      [class.max-w-[36rem]]="view() === 'crear'" [class.max-w-[32rem]]="view() !== 'crear'" aria-labelledby="access-title" (click)="onBackdropClick($event)" (close)="request.set(null)">
      <div class="max-h-[min(92dvh,48rem)] overflow-y-auto overscroll-contain max-sm:max-h-dvh">
        <div class="flex items-center justify-between px-6 pt-6 sm:px-10">
          <span class="text-base font-bold" style="color: var(--as-text); letter-spacing: -0.03em;">Sonder</span>
          <button type="button" (click)="close()" aria-label="Cerrar" class="grid size-9 place-items-center rounded-lg transition-colors sd-link" style="color: var(--as-text-secondary);">
            <svg lucideX size="18"></svg>
          </button>
        </div>

        <div class="px-6 pb-9 pt-3 sm:px-10">
          <h2 id="access-title" class="font-bold" style="color: var(--as-text); font-size: 1.5rem; letter-spacing: -0.03em; line-height: 1.2;">{{ copy().title }}</h2>
          <p class="mt-2 text-[15px] leading-relaxed" style="color: var(--as-text-secondary);">{{ copy().subtitle }}</p>

          @if (view() === 'crear') {
            <div role="radiogroup" aria-label="Tipo de cuenta" class="mt-6 grid gap-2.5">
              @for (o of typeOptions; track o.value) {
                <button type="button" role="radio" [attr.aria-checked]="type() === o.value" (click)="type.set(o.value)"
                  class="flex items-start gap-3 rounded-xl px-4 py-3.5 text-left transition-colors"
                  [style.background]="type() === o.value ? 'var(--as-surface)' : 'transparent'"
                  [style.border]="type() === o.value ? '1.5px solid var(--as-accent)' : '1.5px solid var(--as-border-strong)'">
                  <span class="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full" aria-hidden="true"
                    [style.border]="type() === o.value ? '1.5px solid var(--as-accent)' : '1.5px solid var(--as-border-strong)'">
                    @if (type() === o.value) { <span class="size-2.5 rounded-full" style="background: var(--as-accent);"></span> }
                  </span>
                  <span>
                    <span class="block text-[15px] font-semibold" style="color: var(--as-text);">{{ o.title }}</span>
                    <span class="mt-0.5 block text-sm" style="color: var(--as-text-secondary);">{{ o.hint }}</span>
                  </span>
                </button>
              }
            </div>
          }

          <div [class]="view() === 'crear' ? 'mt-7' : 'mt-6'">
            @switch (view()) {
              @case ('entrar') { <app-login-form [type]="type()" [volver]="request()?.volver" [expired]="request()?.expirada ?? false" (createAccount)="signUp(type())" /> }
              @case ('recuperar') { <app-forgot-form /> }
              @case ('restablecer') {
                <app-reset-form [token]="request()?.token ?? ''" [email]="request()?.email ?? ''" [type]="type()" [volver]="request()?.volver" (signIn)="go('entrar')" />
              }
              @case ('crear') {
                @if (type() === 'suppliers') { <app-supplier-signup-form (go)="go($event)" /> } @else { <app-company-signup-form (go)="go($event)" /> }
              }
            }
          </div>

          <ul class="mt-6 space-y-2 text-sm" style="color: var(--as-text-secondary);">
            @for (l of links(); track l.view) {
              <li><button type="button" (click)="go(l.view)" class="font-medium underline underline-offset-4 sd-link" style="color: var(--as-text-secondary);">{{ l.label }}</button></li>
            }
          </ul>

          @if (view() === 'entrar') {
            <section aria-labelledby="signup-prompt" class="mt-7 pt-6" style="border-top: 1px solid var(--as-border);">
              <h3 id="signup-prompt" class="text-sm font-semibold" style="color: var(--as-text);">{{ signupPrompt }}</h3>
              <div class="mt-3 grid gap-2.5 sm:grid-cols-2">
                @for (c of signupChoices; track c.value) {
                  <button type="button" (click)="signUp(c.value)"
                    class="sd-choice group flex items-start justify-between gap-2 rounded-xl px-4 py-3.5 text-left transition-colors"
                    style="border: 1.5px solid var(--as-border-strong);">
                    <span>
                      <span class="block text-[15px] font-semibold" style="color: var(--as-text);">{{ c.title }}</span>
                      <span class="mt-0.5 block text-[13px] leading-snug" style="color: var(--as-text-secondary);">{{ c.hint }}</span>
                    </span>
                    <svg lucideArrowRight size="16" aria-hidden="true" class="mt-1 shrink-0 transition-transform group-hover:translate-x-0.5" style="color: var(--as-accent);"></svg>
                  </button>
                }
              </div>
            </section>
          }
        </div>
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
  protected readonly signupPrompt = SIGNUP_PROMPT;
  protected readonly signupChoices = SIGNUP_CHOICES;
  protected readonly copy = computed(() => viewCopy(this.view(), this.type(), !!this.request()?.invite));
  protected readonly links = computed(() => footerLinks(this.view()));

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
  /** Spec 063 · CA-2: abre "Crear cuenta" con el tipo ya marcado. */
  protected signUp(type: AccountType) { this.type.set(type); this.view.set('crear'); }
  protected close() { if (this.request()) this.request.set(null); }

  /** Solo cuenta el click sobre el propio `<dialog>` (el fondo). Un Enter en un campo dispara un click sintético en (0,0) en el botón; no debe cerrar. */
  protected onBackdropClick(e: MouseEvent) {
    if (e.target !== e.currentTarget) return;
    const r = (e.currentTarget as HTMLDialogElement).getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) this.close();
  }
}
