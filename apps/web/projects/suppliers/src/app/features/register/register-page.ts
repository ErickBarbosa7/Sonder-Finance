import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthStore, SdAuthLayout, SdButton, SdField, SdInput, ToastService, toApiError } from 'ui';
import { CompanyFields, buildCompanyForm } from '../portal/company-fields';
import { PortalApi } from '../portal/portal.api';

/** Registro público de proveedor en 2 pasos: cuenta → empresa. */
@Component({
  selector: 'app-register-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, SdAuthLayout, SdButton, SdField, SdInput, CompanyFields],
  template: `
    <sd-auth-layout product="Suppliers" headline="Vende a más empresas." tagline="Regístrate gratis, recibe solicitudes de cotización y da seguimiento a tus órdenes en un solo lugar.">
      <p class="text-sm font-medium text-primary-600">Paso {{ step() + 1 }} de 2</p>
      <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuemin="1" aria-valuemax="2" [attr.aria-valuenow]="step() + 1">
        <div class="h-full rounded-full bg-primary-600 transition-all" [style.width.%]="(step() + 1) * 50"></div>
      </div>
      <h1 class="mt-6 text-2xl font-semibold tracking-tight text-navy-900">{{ step() === 0 ? 'Crea tu cuenta' : 'Datos de tu empresa' }}</h1>
      <p class="mt-1.5 text-sm text-slate-500">{{ step() === 0 ? 'Con ella entrarás al portal de proveedores.' : 'Así te verán las empresas en Sonder.' }}</p>

      @if (step() === 0) {
        <form [formGroup]="account" (ngSubmit)="next()" class="mt-8 space-y-5" novalidate>
          <sd-field label="Tu nombre" for="uname" [error]="accErr('name')">
            <input sdInput id="uname" formControlName="name" autocomplete="name" />
          </sd-field>
          <sd-field label="Correo" for="uemail" [error]="accErr('email')">
            <input sdInput id="uemail" type="email" formControlName="email" autocomplete="email" />
          </sd-field>
          <sd-field label="Contraseña" for="upass" hint="Mínimo 8 caracteres, con letras y números." [error]="accErr('password')">
            <input sdInput id="upass" type="password" formControlName="password" autocomplete="new-password" />
          </sd-field>
          <sd-field label="Confirmar contraseña" for="upass2" [error]="accErr('password_confirmation')">
            <input sdInput id="upass2" type="password" formControlName="password_confirmation" autocomplete="new-password" />
          </sd-field>
          <button sdButton type="submit" size="lg" class="w-full">Continuar</button>
          <p class="text-center text-sm text-slate-500">¿Ya tienes cuenta? <a routerLink="/login" class="font-medium text-primary-600">Inicia sesión</a></p>
        </form>
      } @else {
        <form [formGroup]="company" (ngSubmit)="submit()" class="mt-8 space-y-6" novalidate>
          <app-company-fields [form]="company" [submitted]="submitted()" [serverErrors]="serverErrors()" />
          <div class="flex gap-3">
            <button sdButton type="button" variant="secondary" size="lg" (click)="step.set(0)">Atrás</button>
            <button sdButton type="submit" size="lg" class="flex-1" [loading]="saving()">Crear cuenta</button>
          </div>
        </form>
      }
    </sd-auth-layout>
  `,
})
export class RegisterPage {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(PortalApi);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly step = signal(0);
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly accSubmitted = signal(false);
  protected readonly serverErrors = signal<Record<string, string>>({});

  protected readonly account = this.fb.nonNullable.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.pattern(/(?=.*[A-Za-z])(?=.*\d)/)]],
    password_confirmation: ['', Validators.required],
  });
  protected readonly company = buildCompanyForm(this.fb);

  protected accErr(key: 'name' | 'email' | 'password' | 'password_confirmation'): string | null {
    const server = this.serverErrors()['user.' + key];
    if (server) return server;
    const c = this.account.controls[key];
    if (key === 'password_confirmation' && (c.touched || this.accSubmitted()) && c.value !== this.account.controls.password.value) {
      return 'Las contraseñas no coinciden.';
    }
    if (c.valid || !(c.touched || this.accSubmitted())) return null;
    return { name: 'Escribe tu nombre.', email: 'Escribe un correo válido.', password: 'Mínimo 8 caracteres, con letras y números.', password_confirmation: 'Confirma tu contraseña.' }[key];
  }

  protected next() {
    this.accSubmitted.set(true);
    const v = this.account.getRawValue();
    if (this.account.invalid || v.password !== v.password_confirmation) return;
    if (!this.company.controls.email.value) this.company.controls.email.setValue(v.email);
    this.step.set(1);
  }

  protected async submit() {
    this.submitted.set(true);
    this.serverErrors.set({});
    if (this.company.invalid) return;
    this.saving.set(true);
    try {
      const c = this.company.getRawValue();
      const res = await firstValueFrom(this.api.register({
        user: this.account.getRawValue(),
        supplier: { ...c, rfc: c.rfc.toUpperCase() },
      }));
      this.auth.authenticate(res);
      this.toast.success('¡Bienvenido a Sonder! Tu cuenta está lista.');
      await this.router.navigateByUrl('/inicio');
    } catch (e) {
      const err = toApiError(e);
      this.serverErrors.set(err.fields);
      if (Object.keys(err.fields).some((k) => k.startsWith('user.'))) this.step.set(0);
      if (!Object.keys(err.fields).length) this.toast.error(err.message);
    } finally {
      this.saving.set(false);
    }
  }
}
