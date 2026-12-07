import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { LucideUserPlus, LucideUsers } from '@lucide/angular';
import { API_URL, SdButton, SdCard, SdEmptyState, SdField, SdInput, SdModal, SdPageHeader, SdSkeleton, ToastService, toApiError, SdPersonName, SdPhone, SdTempPasswordModal, personNameValidator, phoneValidator, MESSAGES, joinPersonName } from 'ui';
import { STATE_LABEL, TeamMember, initials, memberActions, memberState } from './team';

/** Spec 023 · CA-1, CA-3: equipo del proveedor. Todas las personas ven lo mismo; aquí se invita y se desactiva. */
@Component({
  selector: 'app-team-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdTempPasswordModal, SdPersonName, SdPhone, ReactiveFormsModule, SdPageHeader, SdCard, SdButton, SdSkeleton, SdEmptyState, SdModal, SdField, SdInput, LucideUserPlus, LucideUsers],
  template: `
    <sd-page-header title="Equipo" description="Las personas que usan la cuenta de tu empresa. Todas ven las mismas solicitudes, cotizaciones y órdenes.">
      <button sdButton (click)="openInvite()"><svg lucideUserPlus size="16" aria-hidden="true"></svg> Invitar persona</button>
    </sd-page-header>

    @if (team.isLoading() && !team.hasValue()) {
      <sd-skeleton class="h-64 rounded-xl" />
    } @else if (members().length === 0) {
      <sd-card><sd-empty-state title="Aún no hay personas" description="Invita a tu equipo para que usen la cuenta sin compartir contraseña.">
        <svg emptyIcon lucideUsers size="22"></svg>
      </sd-empty-state></sd-card>
    } @else {
      <ul class="overflow-hidden rounded-[var(--radius-card)] border border-slate-200 bg-white">
        @for (m of members(); track m.id) {
          @let a = actions(m);
          @let st = state(m);
          <li class="flex flex-wrap items-center gap-4 border-t border-slate-100 px-5 py-4 first:border-t-0">
            <span class="grid size-10 shrink-0 place-items-center rounded-full bg-primary-50 text-sm font-semibold text-primary-700" aria-hidden="true">{{ initials(m.name) }}</span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-semibold text-navy-900">{{ m.name }} @if (m.is_me) { <span class="font-normal text-slate-500">(tú)</span> }</p>
              <p class="truncate text-sm text-slate-500">{{ m.email }}@if (m.phone) { · {{ m.phone }} }</p>
            </div>
            <span [class]="'rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ' + st.cls">{{ st.label }}</span>
            <div class="flex items-center gap-2">
              @if (!m.is_me) { <button sdButton [variant]="m.pending ? 'primary' : 'secondary'" size="sm" type="button" (click)="openPassword(m)">{{ m.pending ? 'Asignar contraseña' : 'Restablecer contraseña' }}</button> }
              @if (a.canResend) { <button sdButton variant="secondary" size="sm" type="button" [loading]="busy() === m.id" (click)="resend(m)">Reenviar invitación</button> }
              @if (a.canDeactivate) { <button sdButton variant="secondary" size="sm" type="button" (click)="confirm.set(m)">Desactivar</button> }
              @else if (m.is_active) { <button sdButton variant="secondary" size="sm" type="button" [disabled]="true" [title]="a.why ?? ''">Desactivar</button> }
              @if (a.canActivate) { <button sdButton size="sm" type="button" [loading]="busy() === m.id" (click)="setActive(m, true)">Activar</button> }
            </div>
          </li>
        }
      </ul>
      <p class="mt-3 text-sm text-slate-500">Una persona desactivada no puede entrar, pero lo que hizo se conserva con su nombre.</p>
    }

    <sd-modal title="Invitar persona" [description]="deliver() ? 'Verás una contraseña temporal para entregársela. Entrará a la misma cuenta de tu empresa.' : 'Le enviaremos un correo para que cree su contraseña. Entrará a la misma cuenta de tu empresa.'" [(open)]="inviteOpen">
      <form [formGroup]="form" (ngSubmit)="invite()" class="space-y-4" novalidate id="invite-form">
        <div class="grid gap-4 sm:grid-cols-2">
          <sd-field label="Nombre" for="m-first-name" [required]="true" [error]="err('first_name')">
            <input sdInput sdPersonName id="m-first-name" formControlName="first_name" maxlength="60" placeholder="Ej. Ana" />
          </sd-field>
          <sd-field label="Apellido" for="m-last-name" [required]="true" [error]="err('last_name')">
            <input sdInput sdPersonName id="m-last-name" formControlName="last_name" maxlength="60" placeholder="Ej. Torres" />
          </sd-field>
        </div>
        <sd-field label="Correo" for="m-email" [required]="true" [error]="err('email')">
          <input sdInput id="m-email" type="email" formControlName="email" autocomplete="off" maxlength="160" placeholder="persona@tuempresa.com" />
        </sd-field>
        <sd-field label="Teléfono" for="m-phone" hint="Opcional. 10 dígitos." [error]="err('phone')"><input sdInput sdPhone id="m-phone" type="tel" formControlName="phone" autocomplete="off" /></sd-field>
        <label class="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5 text-sm hover:bg-slate-50 has-checked:border-primary-600 has-checked:bg-primary-50/60">
          <input type="checkbox" class="mt-0.5" [checked]="deliver()" (change)="deliver.set($any($event.target).checked)" />
          <span><span class="block font-medium text-navy-900">Entregar la contraseña yo mismo</span><span class="block text-xs text-slate-500">No envía correo. Verás una contraseña temporal para dársela por tu medio.</span></span>
        </label>
      </form>
      <ng-container modalActions>
        <button sdButton variant="secondary" type="button" (click)="inviteOpen.set(false)">Cancelar</button>
        <button sdButton type="submit" form="invite-form" [loading]="saving()">{{ deliver() ? 'Agregar persona' : 'Enviar invitación' }}</button>
      </ng-container>
    </sd-modal>

    <sd-temp-password-modal [open]="passwordOpen()" (openChange)="onPasswordOpen($event)" [name]="passwordTarget()?.name ?? ''" [reset]="passwordTarget()?.pending === false"
      [saving]="saving()" [error]="errors()['password'] ?? null" [issued]="issued()" (confirm)="assignPassword($event)" />

    <sd-modal [title]="'¿Desactivar a ' + (confirm()?.name ?? '') + '?'" description="Dejará de poder entrar y de recibir avisos. Lo que hizo se conserva. Puedes volver a activarla cuando quieras."
      [open]="!!confirm()" (openChange)="!$event && confirm.set(null)">
      <ng-container modalActions>
        <button sdButton variant="secondary" type="button" (click)="confirm.set(null)">Cancelar</button>
        <button sdButton variant="danger" type="button" [loading]="busy() === confirm()?.id" (click)="setActive(confirm()!, false)">Desactivar</button>
      </ng-container>
    </sd-modal>
  `,
})
export class TeamPage {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);
  private readonly toast = inject(ToastService);
  protected readonly initials = initials;
  protected readonly state = (m: TeamMember) => STATE_LABEL[memberState(m)];
  protected readonly team = rxResource({ stream: () => this.http.get<{ data: TeamMember[] }>(`${this.base}/supplier/team`) });
  protected readonly members = computed(() => (this.team.hasValue() ? this.team.value().data : []));
  protected readonly actions = (m: TeamMember) => memberActions(m, this.members());

  protected readonly inviteOpen = signal(false);
  protected readonly deliver = signal(false);
  /** Spec 051: acceso sin correo. */
  protected readonly passwordOpen = signal(false);
  protected readonly passwordTarget = signal<TeamMember | null>(null);
  protected readonly issued = signal<string | null>(null);
  protected readonly confirm = signal<TeamMember | null>(null);
  protected readonly saving = signal(false);
  protected readonly busy = signal<number | null>(null);
  protected readonly errors = signal<Record<string, string>>({});
  protected readonly submitted = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    first_name: ['', [Validators.required, personNameValidator]], last_name: ['', [Validators.required, personNameValidator]], email: ['', [Validators.required, Validators.email]], phone: ['', phoneValidator],
  });

  protected err(field: 'first_name' | 'last_name' | 'email' | 'phone'): string | null {
    const server = this.errors()[field];
    if (server) return server;
    if (!this.submitted()) return null;
    const c = this.form.controls[field];
    if ((field === 'first_name' || field === 'last_name') && c.errors?.['personName']) return MESSAGES.personName;
    if (field === 'first_name' && c.invalid) return 'Escribe el nombre.';
    if (field === 'last_name' && c.invalid) return 'Escribe el apellido.';
    if (field === 'phone' && c.invalid) return MESSAGES.phone;
    if (field === 'email' && c.invalid) return 'Escribe un correo válido.';
    return null;
  }

  protected openInvite() { this.form.reset(); this.deliver.set(false); this.errors.set({}); this.submitted.set(false); this.inviteOpen.set(true); }

  protected async invite() {
    this.submitted.set(true);
    this.errors.set({});
    if (this.form.invalid) return;
    this.saving.set(true);
    try {
      const v = this.form.getRawValue();
      const res = await firstValueFrom(this.http.post<{ data: TeamMember; message: string; password: string | null }>(`${this.base}/supplier/team`, { name: joinPersonName(v.first_name, v.last_name), email: v.email.trim(), phone: v.phone.trim() || null, deliver_password: this.deliver() }));
      this.inviteOpen.set(false);
      this.team.reload();
      if (res.password) { // CA-11: sin correo, se entrega la contraseña temporal
        this.passwordTarget.set(res.data);
        this.issued.set(res.password);
        this.passwordOpen.set(true);
      } else {
        this.toast.success(res.message);
      }
    } catch (e) {
      const err = toApiError(e);
      const fields = { ...err.fields };
      if (fields['name'] && !fields['first_name']) fields['first_name'] = fields['name'];
      this.errors.set(fields);
      if (!Object.keys(fields).length) this.toast.error(err.message);
    } finally {
      this.saving.set(false);
    }
  }

  protected async setActive(m: TeamMember, active: boolean) {
    this.busy.set(m.id);
    try {
      await firstValueFrom(this.http.patch(`${this.base}/supplier/team/${m.id}`, { is_active: active }));
      this.toast.success(active ? `${m.name} ya puede entrar de nuevo.` : `Desactivamos a ${m.name}.`);
      this.confirm.set(null);
      this.team.reload();
    } catch (e) {
      const err = toApiError(e);
      this.toast.error(err.fields['is_active'] ?? err.message);
    } finally {
      this.busy.set(null);
    }
  }

  protected async resend(m: TeamMember) {
    this.busy.set(m.id);
    try {
      const res = await firstValueFrom(this.http.post<{ message: string }>(`${this.base}/supplier/team/${m.id}/resend`, {}));
      this.toast.success(res.message);
    } catch (e) {
      this.toast.error(toApiError(e).message);
    } finally {
      this.busy.set(null);
    }
  }

  protected openPassword(m: TeamMember) {
    this.errors.set({});
    this.issued.set(null);
    this.passwordTarget.set(m);
    this.passwordOpen.set(true);
  }

  protected onPasswordOpen(open: boolean) {
    this.passwordOpen.set(open);
    if (!open) {
      this.passwordTarget.set(null);
      this.issued.set(null);
      this.team.reload();
    }
  }

  /** Spec 051 · CA-3, CA-13: asigna o restablece la contraseña de alguien del equipo. */
  protected async assignPassword(typed: string | null) {
    const m = this.passwordTarget();
    if (!m) return;
    this.saving.set(true);
    try {
      const res = await firstValueFrom(this.http.post<{ password: string | null }>(`${this.base}/supplier/team/${m.id}/password`, typed ? { password: typed } : {}));
      if (res.password) this.issued.set(res.password);
      else { this.toast.success(`${m.name} ya puede entrar con la contraseña que escribiste.`); this.onPasswordOpen(false); }
    } catch (e) {
      const err = toApiError(e);
      this.errors.set(err.fields);
      if (!Object.keys(err.fields).length) this.toast.error(err.message);
    } finally {
      this.saving.set(false);
    }
  }
}
