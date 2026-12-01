import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SdForgotPage, SdLoginPage, SdResetPage } from 'ui';

@Component({
  selector: 'app-login-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdLoginPage, RouterLink],
  template: `<sd-login-page product="Suppliers" headline="Recibe solicitudes de cotización y vende más." tagline="Responde cotizaciones, da seguimiento a tus órdenes y conecta con nuevas empresas." [volver]="volver()" [expirada]="expirada()">
    <p class="mt-8 rounded-lg bg-primary-50 px-4 py-3 text-center text-sm text-primary-700">
      ¿Eres proveedor nuevo? <a routerLink="/registro" class="font-semibold underline-offset-2 hover:underline">Crea tu cuenta gratis</a>
    </p>
  </sd-login-page>`,
})
export class LoginPage {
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
  template: `<sd-reset-page product="Suppliers" [token]="token()" [email]="email()" [invite]="invite()" />`,
})
export class ResetPage {
  readonly token = input('');
  readonly email = input('');
  readonly invite = input<string>();
}
