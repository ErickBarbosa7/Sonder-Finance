import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SdForgotPage, SdLoginPage, SdResetPage, LANDING_URL, SdHandoffPage, goToLanding } from 'ui';

@Component({
  selector: 'app-login-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdLoginPage, RouterLink],
  template: `<sd-login-page product="Suppliers" [volver]="volver()" [expirada]="expirada()">
    <p class="mt-8 rounded-lg bg-primary-50 px-4 py-3 text-center text-sm text-primary-700">
      ¿Eres proveedor nuevo? <a routerLink="/registro" class="font-semibold underline-offset-2 hover:underline">Crea tu cuenta gratis</a>
    </p>
  </sd-login-page>`,
})
export class LoginPage implements OnInit {
  // Spec 018 · CA-8: el login vive en la landing; aquí solo se redirige.
  private readonly landing = inject(LANDING_URL);
  ngOnInit(): void {
    if (this.landing) goToLanding(this.landing, 'suppliers', { volver: this.volver(), expirada: this.expirada() });
  }

  readonly volver = input<string>();
  readonly expirada = input<string>();
}

@Component({
  selector: 'app-forgot-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdForgotPage],
  template: `<sd-forgot-page product="Suppliers" />`,
})
export class ForgotPage {}

@Component({
  selector: 'app-reset-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdResetPage],
  template: `<sd-reset-page product="Suppliers" [token]="token()" [email]="email()" [invite]="invite()" [volver]="volver()" />`,
})
export class ResetPage {
  readonly token = input('');
  readonly email = input('');
  readonly invite = input<string>();
  readonly volver = input<string>();
}

/** Spec 018: recibe la sesión abierta en la landing (`/entrar#token=…`). */
@Component({
  selector: 'app-handoff-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdHandoffPage],
  template: `<sd-handoff-page />`,
})
export class HandoffPage {}
