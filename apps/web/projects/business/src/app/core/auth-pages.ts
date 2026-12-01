import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { SdForgotPage, SdLoginPage, SdResetPage } from 'ui';

@Component({
  selector: 'app-login-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdLoginPage],
  template: `<sd-login-page product="Business" headline="Todas tus compras, en un solo lugar." tagline="Solicitudes, cotizaciones y órdenes de compra con trazabilidad completa." [volver]="volver()" [expirada]="expirada()" />`,
})
export class LoginPage {
  readonly volver = input<string>();
  readonly expirada = input<string>();
}

@Component({
  selector: 'app-forgot-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdForgotPage],
  template: `<sd-forgot-page product="Business" />`,
})
export class ForgotPage {}

@Component({
  selector: 'app-reset-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdResetPage],
  template: `<sd-reset-page product="Business" [token]="token()" [email]="email()" [invite]="invite()" />`,
})
export class ResetPage {
  readonly token = input('');
  readonly email = input('');
  readonly invite = input<string>();
}
