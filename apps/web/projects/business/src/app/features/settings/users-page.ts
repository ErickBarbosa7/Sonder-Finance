import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { LucideBuilding2, LucideEllipsis, LucideKeyRound, LucidePencil, LucideRotateCw, LucideSearch, LucideUserCheck, LucideUserMinus, LucideUserPlus, LucideUsers } from '@lucide/angular';
import { AuthStore, CompanyRole, ROLE_LABELS, SdButton, SdCard, SdEmptyState, SdField, SdInput, SdModal, SdPageHeader, SdSkeleton, SdTable, ToastService, toApiError, SdHelp, SdSelect, SelectOption, SdPersonName, joinPersonName, SdListControls, SdTempPasswordModal, ListFilterState, parseListFilters, listFilterParams, applyListFilters } from 'ui';
import { Router } from '@angular/router';
import { CompanyUser, SettingsApi } from './settings.api';

const ASSIGNABLE: CompanyRole[] = ['admin', 'buyer', 'requester'];
const ROLE_HINT: Record<string, string> = {
  admin: 'Configura la empresa y aprueba solicitudes de compra.',
  buyer: 'Cotiza, compara, genera órdenes y registra recepciones.',
  requester: 'Crea solicitudes desde la app móvil.',
};

@Component({
  selector: 'app-users-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdTempPasswordModal, SdListControls, SdPersonName, SdSelect, SdHelp, FormsModule, ReactiveFormsModule, SdPageHeader, SdCard, SdButton, SdTable, SdSkeleton, SdEmptyState, SdModal, SdField, SdInput,
    LucideUserPlus, LucideUsers, LucideSearch, LucideBuilding2, LucideEllipsis, LucideKeyRound, LucidePencil, LucideRotateCw, LucideUserMinus, LucideUserCheck],
  host: {
    '(document:click)': 'closeMenuOutside($event)',
    '(document:keydown.escape)': 'menu.set(null)',
    '(window:resize)': 'menu.set(null)',
    '(window:scroll)': 'menu.set(null)',
  },
  template: `
    <sd-page-header title="Usuarios" description="Personas de tu empresa, sus roles y departamento.">
      <sd-help topic="users" />
      <button sdButton (click)="openInvite()"><svg lucideUserPlus size="16" aria-hidden="true"></svg> Invitar usuario</button>
    </sd-page-header>

    <sd-card [padded]="false">
      <div class="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4">
        <label class="relative w-full max-w-xs">
          <span class="sr-only">Buscar usuario</span>
          <svg lucideSearch size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true"></svg>
          <input sdInput type="search" class="pl-9" placeholder="Buscar por nombre o correo" maxlength="100" (input)="search.set($any($event.target).value)" />
        </label>
        <sd-list-controls [state]="filterState()" [withDate]="false" (stateChange)="setFilters($event)" />
        <p class="ml-auto text-sm text-slate-500 tabular">{{ filtered().length }} usuarios</p>
      </div>

      @if (users.isLoading() && !users.hasValue()) {
        <div class="space-y-3 p-5">@for (i of [1,2,3,4]; track i) { <sd-skeleton class="h-10" /> }</div>
      } @else if (users.error()) {
        <sd-empty-state title="No pudimos cargar los usuarios" description="Revisa tu conexión e inténtalo de nuevo.">
          <button sdButton variant="secondary" (click)="users.reload()">Reintentar</button>
        </sd-empty-state>
      } @else if (filtered().length === 0) {
        <sd-empty-state title="Sin resultados" description="No hay usuarios que coincidan con tu búsqueda.">
          <svg emptyIcon lucideUsers size="22"></svg>
        </sd-empty-state>
      } @else {
        <div class="overflow-x-auto">
          <table sdTable>
            <thead><tr><th scope="col">Nombre</th><th scope="col">Departamento</th><th scope="col">Roles</th><th scope="col">Estado</th><th scope="col"><span class="sr-only">Acciones</span></th></tr></thead>
            <tbody>
              @for (u of filtered(); track u.id) {
                <tr>
                  <td>
                    <div class="flex items-center gap-3">
                      <span class="grid size-9 shrink-0 place-items-center rounded-full bg-primary-50 text-xs font-semibold text-primary-700" aria-hidden="true">{{ initials(u.name) }}</span>
                      <div class="min-w-0">
                        <p class="truncate font-medium text-navy-900">{{ u.name }}</p>
                        <p class="truncate text-xs text-slate-500">{{ u.email }}</p>
                      </div>
                    </div>
                  </td>
                  <td>{{ u.department?.name ?? '—' }}</td>
                  <td>
                    <div class="flex flex-wrap gap-1">
                      @for (r of u.roles; track r) {
                        <span class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{{ roleLabel(r) }}</span>
                      }
                    </div>
                  </td>
                  <td>
                    @if (u.pending) {
                      <span class="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-warning-800"><span class="size-1.5 rounded-full bg-warning-500"></span>Invitación pendiente</span>
                    } @else if (u.is_active) {
                      <span class="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-success-800"><span class="size-1.5 rounded-full bg-success-600"></span>Activo</span>
                    } @else {
                      <span class="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-slate-500"><span class="size-1.5 rounded-full bg-slate-400"></span>Inactivo</span>
                    }
                  </td>
                  <td class="whitespace-nowrap text-right">
                    <div class="flex items-center justify-end gap-1.5">
                      @if (u.pending) {
                        <button sdButton variant="secondary" size="sm" (click)="openPassword(u)">Asignar contraseña</button>
                      }
                        <button type="button" data-row-menu aria-haspopup="menu" [attr.aria-expanded]="menu()?.user?.id === u.id" [attr.aria-label]="'Más acciones para ' + u.name" (click)="toggleMenu($event, u)"
                          class="grid size-8 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40">
                          <svg lucideEllipsis size="18" aria-hidden="true"></svg>
                        </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </sd-card>

    @if (menu(); as m) {
      <div data-row-menu role="menu" class="fixed z-40 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg" [style.top.px]="m.top" [style.right.px]="m.right">
        <button type="button" role="menuitem" (click)="menu.set(null); openDepartment(m.user)" class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none">
          <svg lucideBuilding2 size="15" aria-hidden="true"></svg> Cambiar departamento
        </button>
        @if (m.user.id !== auth.user()?.id) {
        <div class="my-1.5 h-px bg-slate-100" role="separator"></div>
        @if (m.user.pending) {
          <button type="button" role="menuitem" [disabled]="resending() === m.user.id" (click)="menu.set(null); resend(m.user)" class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none disabled:opacity-60">
            <svg lucideRotateCw size="15" aria-hidden="true"></svg> Reenviar invitación
          </button>
          <button type="button" role="menuitem" (click)="menu.set(null); openEmail(m.user)" class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none">
            <svg lucidePencil size="15" aria-hidden="true"></svg> Corregir correo
          </button>
        } @else {
          <button type="button" role="menuitem" (click)="menu.set(null); openPassword(m.user)" class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none">
            <svg lucideKeyRound size="15" aria-hidden="true"></svg> Restablecer contraseña
          </button>
        }
        <div class="my-1.5 h-px bg-slate-100" role="separator"></div>
        <button type="button" role="menuitem" (click)="menu.set(null); toggleActive(m.user)"
          class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium hover:bg-slate-50 focus-visible:outline-none" [class]="m.user.is_active ? 'text-danger-600 hover:bg-danger-50' : 'text-slate-700'">
          @if (m.user.is_active) { <svg lucideUserMinus size="15" aria-hidden="true"></svg> Desactivar } @else { <svg lucideUserCheck size="15" aria-hidden="true"></svg> Activar }
        </button>
        }
      </div>
    }

    <sd-temp-password-modal [open]="passwordOpen()" (openChange)="onPasswordOpen($event)" [name]="passwordTarget()?.name ?? ''" [reset]="passwordTarget()?.pending === false"
      [saving]="saving()" [error]="err('password')" [issued]="issued()" (confirm)="assign($event)" />

    <sd-modal title="Cambiar departamento" size="lg" [description]="deptTarget() ? 'Para ' + deptTarget()!.name + '.' : ''" [open]="!!deptTarget()" (openChange)="!$event && deptTarget.set(null)">
      <div class="min-h-72">
        <sd-field label="Departamento" for="edit-department" hint="Opcional. Puedes cambiarlo cuando quieras." [error]="err('department_id')">
          <sd-select inputId="edit-department" [ngModel]="deptValue()" (ngModelChange)="deptValue.set($event)" [ngModelOptions]="{ standalone: true }" [options]="editDepartmentOptions()" placeholder="Sin departamento" />
        </sd-field>
      </div>
      <ng-container modalActions>
        <button sdButton variant="secondary" type="button" (click)="deptTarget.set(null)">Cancelar</button>
        <button sdButton type="button" [loading]="saving()" (click)="saveDepartment()">Guardar</button>
      </ng-container>
    </sd-modal>

    <sd-modal title="Corregir correo" [description]="emailTarget() ? 'Para ' + emailTarget()!.name + '. Aún no activa su cuenta.' : ''" [open]="!!emailTarget()" (openChange)="!$event && emailTarget.set(null)">
      <sd-field label="Correo" for="fix-email" [required]="true" [error]="err('email')">
        <input sdInput id="fix-email" type="email" autocomplete="off" maxlength="160" [value]="newEmail()" (input)="newEmail.set($any($event.target).value)" />
      </sd-field>
      <ng-container modalActions>
        <button sdButton variant="secondary" type="button" (click)="emailTarget.set(null)">Cancelar</button>
        <button sdButton type="button" [loading]="saving()" (click)="saveEmail()">Guardar correo</button>
      </ng-container>
    </sd-modal>

    <sd-modal size="lg" title="Invitar usuario" description="Agrega a una persona de tu empresa y elige qué podrá hacer." [(open)]="inviteOpen">
      <form id="invite-form" [formGroup]="form" (ngSubmit)="invite()" class="space-y-6" novalidate>
        <div class="grid gap-6 md:grid-cols-2">
          <section aria-labelledby="inv-person" class="space-y-4">
            <h3 id="inv-person" class="text-sm font-semibold text-navy-900">1. Datos de la persona</h3>
            <div class="grid gap-4 sm:grid-cols-2">
              <sd-field label="Nombre" for="first-name" [required]="true" [error]="err('first_name')">
                <input sdInput sdPersonName id="first-name" formControlName="first_name" maxlength="60" placeholder="Ej. Ana" />
              </sd-field>
              <sd-field label="Apellido" for="last-name" [required]="true" [error]="err('last_name')">
                <input sdInput sdPersonName id="last-name" formControlName="last_name" maxlength="60" placeholder="Ej. Torres" />
              </sd-field>
            </div>
            <sd-field label="Correo" for="email" [required]="true" [error]="err('email')" hint="Con este correo entrará a Sonder.">
              <input sdInput id="email" type="email" formControlName="email" autocomplete="off" maxlength="160" placeholder="persona@tuempresa.com" />
            </sd-field>
            <sd-field label="Departamento" for="department" [optional]="true" [error]="err('department_id')">
              <sd-select inputId="department" formControlName="department_id" [options]="departmentOptions()" placeholder="Sin departamento" />
            </sd-field>
          </section>

          <fieldset aria-labelledby="inv-roles" class="space-y-3">
            <legend id="inv-roles" class="text-sm font-semibold text-navy-900">2. ¿Qué podrá hacer? <span class="text-danger-600" aria-hidden="true">*</span></legend>
            <p class="text-xs text-slate-500">Puedes elegir más de un rol.</p>
            <div class="space-y-2">
              @for (r of assignable; track r) {
                <label class="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5 transition-colors hover:border-slate-300 hover:bg-slate-50 has-checked:border-primary-600 has-checked:bg-primary-50/60 has-checked:ring-1 has-checked:ring-primary-600">
                  <input type="checkbox" class="mt-0.5" [checked]="selectedRoles().includes(r)" (change)="toggleRole(r)" />
                  <span>
                    <span class="block text-sm font-medium text-navy-900">{{ roleLabel(r) }}</span>
                    <span class="block text-xs text-slate-500">{{ roleHint[r] }}</span>
                  </span>
                </label>
              }
            </div>
            @if (err('roles')) { <p class="text-sm text-danger-600" role="alert">{{ err('roles') }}</p> }
          </fieldset>
        </div>

        <fieldset aria-labelledby="inv-access" class="border-t border-slate-200 pt-5">
          <legend id="inv-access" class="mb-3 text-sm font-semibold text-navy-900">3. ¿Cómo recibirá su acceso?</legend>
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5 transition-colors hover:bg-slate-50 has-checked:border-primary-600 has-checked:bg-primary-50/60 has-checked:ring-1 has-checked:ring-primary-600">
              <input type="radio" name="invite-access" class="mt-0.5" [checked]="!deliver()" (change)="deliver.set(false)" />
              <span><span class="block text-sm font-medium text-navy-900">Enviar invitación por correo</span><span class="block text-xs text-slate-500">La persona recibe un enlace para crear su contraseña.</span></span>
            </label>
            <label class="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5 transition-colors hover:bg-slate-50 has-checked:border-primary-600 has-checked:bg-primary-50/60 has-checked:ring-1 has-checked:ring-primary-600">
              <input type="radio" name="invite-access" class="mt-0.5" [checked]="deliver()" (change)="deliver.set(true)" />
              <span><span class="block text-sm font-medium text-navy-900">Entregar una contraseña temporal</span><span class="block text-xs text-slate-500">Sin correo. Verás la contraseña una sola vez para dársela por tu medio.</span></span>
            </label>
          </div>
        </fieldset>
      </form>
      <ng-container modalActions>
        <button sdButton variant="secondary" type="button" (click)="inviteOpen.set(false)">Cancelar</button>
        <button sdButton type="submit" form="invite-form" [loading]="saving()">{{ deliver() ? 'Crear usuario' : 'Enviar invitación' }}</button>
      </ng-container>
    </sd-modal>
  `,
})
export class UsersPage {
  protected readonly auth = inject(AuthStore);
  private readonly api = inject(SettingsApi);
  private readonly toast = inject(ToastService);

  protected readonly users = rxResource({ stream: () => this.api.users() });
  protected readonly departments = rxResource({ stream: () => this.api.departments() });
  protected readonly departmentOptions = computed<SelectOption<number | null>[]>(() => [
    { value: null, label: 'Sin departamento', hint: 'Puedes asignarlo después' },
    ...(this.departments.value()?.data ?? []).map((d) => ({ value: d.id, label: d.name })),
  ]);
  protected readonly search = signal('');
  /** Spec 044: orden persistido en la URL; sin fechas en esta lista. */
  readonly orden = input<string>();
  private readonly router = inject(Router);
  protected readonly filterState = computed(() => parseListFilters({ orden: this.orden() }));
  protected setFilters(s: ListFilterState) { void this.router.navigate([], { queryParams: listFilterParams(s), queryParamsHandling: 'merge' }); }

  protected readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const list = this.users.value()?.data ?? [];
    const found = q ? list.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) : list;
    return applyListFilters(found, this.filterState(), { date: () => null, seq: (u) => u.id, name: (u) => u.name });
  });

  protected readonly assignable = ASSIGNABLE;
  protected readonly roleHint = ROLE_HINT;
  protected readonly inviteOpen = signal(false);
  protected readonly deliver = signal(false);
  protected readonly saving = signal(false);
  protected readonly selectedRoles = signal<CompanyRole[]>(['requester']);
  protected readonly errors = signal<Record<string, string>>({});
  protected readonly form = inject(FormBuilder).group({
    first_name: ['', Validators.required],
    last_name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    department_id: [null as number | null],
  });

  protected roleLabel(r: CompanyRole) { return ROLE_LABELS[r]; }
  protected initials(name: string) { return name.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase(); }
  protected err(field: string) { return this.errors()[field] ?? this.errors()[field + '.0'] ?? null; }

  protected openInvite() {
    this.form.reset({ first_name: '', last_name: '', email: '', department_id: null });
    this.selectedRoles.set(['requester']);
    this.deliver.set(false);
    this.errors.set({});
    this.inviteOpen.set(true);
  }

  protected toggleRole(r: CompanyRole) {
    this.selectedRoles.update((list) => (list.includes(r) ? list.filter((x) => x !== r) : [...list, r]));
  }

  protected async invite() {
    const v = this.form.getRawValue();
    const local: Record<string, string> = {};
    if (!v.first_name?.trim()) local['first_name'] = 'Escribe el nombre.';
    if (!v.last_name?.trim()) local['last_name'] = 'Escribe el apellido.';
    if (this.form.controls.email.invalid) local['email'] = 'Escribe un correo válido.';
    if (this.selectedRoles().length === 0) local['roles'] = 'Elige al menos un rol.';
    this.errors.set(local);
    if (Object.keys(local).length) return;

    this.saving.set(true);
    try {
      const name = joinPersonName(v.first_name ?? '', v.last_name ?? '');
      const res = await firstValueFrom(this.api.inviteUser({ name, email: v.email!, department_id: v.department_id ?? null, roles: this.selectedRoles(), deliver_password: this.deliver() }));
      this.inviteOpen.set(false);
      this.users.reload();
      if (res.password) { // spec 053 · CA-11: sin correo, se entrega la contraseña temporal
        this.passwordTarget.set(res.data);
        this.issued.set(res.password);
        this.passwordOpen.set(true);
      } else {
        this.toast.success(`Invitación enviada a ${v.email}.`);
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

  /** Spec 047 · CA-2, CA-4: el admin da acceso sin depender del correo. */
  protected readonly passwordTarget = signal<CompanyUser | null>(null);
  protected readonly passwordOpen = signal(false);
  protected readonly issued = signal<string | null>(null);
  protected readonly emailTarget = signal<CompanyUser | null>(null);
  /** Spec 057: cambiar el departamento de una persona. */
  protected readonly deptTarget = signal<CompanyUser | null>(null);
  protected readonly deptValue = signal<number | null>(null);
  protected readonly editDepartmentOptions = computed<SelectOption<number | null>[]>(() => [
    { value: null, label: 'Sin departamento' },
    ...(this.departments.value()?.data ?? []).map((d) => ({ value: d.id, label: d.name })),
  ]);
  protected readonly newEmail = signal('');
  protected readonly resending = signal<number | null>(null);

  /** Menú ⋯ de cada fila pendiente. Va con `fixed` para que la tabla con scroll no lo recorte. */
  protected readonly menu = signal<{ user: CompanyUser; top: number; right: number } | null>(null);

  protected toggleMenu(e: Event, user: CompanyUser) {
    e.stopPropagation();
    if (this.menu()?.user.id === user.id) { this.menu.set(null); return; }
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this.menu.set({ user, top: r.bottom + 4, right: window.innerWidth - r.right });
  }

  protected closeMenuOutside(e: Event) {
    if (this.menu() && !(e.target as HTMLElement).closest('[data-row-menu]')) this.menu.set(null);
  }

  protected openPassword(u: CompanyUser) {
    this.errors.set({});
    this.issued.set(null);
    this.passwordTarget.set(u);
    this.passwordOpen.set(true);
  }

  protected onPasswordOpen(open: boolean) {
    this.passwordOpen.set(open);
    if (!open) {
      this.passwordTarget.set(null);
      this.issued.set(null);
      this.users.reload();
    }
  }

  protected async assign(typed: string | null) {
    const u = this.passwordTarget();
    if (!u) return;
    this.saving.set(true);
    try {
      const res = await firstValueFrom(this.api.assignPassword(u.id, typed));
      if (res.password) this.issued.set(res.password);
      else { this.toast.success(`${u.name} ya puede entrar con la contraseña que escribiste.`); this.onPasswordOpen(false); }
    } catch (e) {
      const err = toApiError(e);
      this.errors.set(err.fields);
      if (!Object.keys(err.fields).length) this.toast.error(err.message);
    } finally {
      this.saving.set(false);
    }
  }

  protected async resend(u: CompanyUser) {
    this.resending.set(u.id);
    try {
      const res = await firstValueFrom(this.api.resendInvite(u.id));
      this.toast.success(res.message);
    } catch (e) {
      this.toast.error(toApiError(e).message);
    } finally {
      this.resending.set(null);
    }
  }

  protected openEmail(u: CompanyUser) {
    this.errors.set({});
    this.newEmail.set(u.email);
    this.emailTarget.set(u);
  }

  protected async saveEmail() {
    const u = this.emailTarget();
    if (!u) return;
    this.saving.set(true);
    try {
      await firstValueFrom(this.api.changeEmail(u.id, this.newEmail().trim()));
      this.emailTarget.set(null);
      this.toast.success(`Actualizamos el correo de ${u.name}.`);
      this.users.reload();
    } catch (e) {
      const err = toApiError(e);
      this.errors.set(err.fields);
      if (!Object.keys(err.fields).length) this.toast.error(err.message);
    } finally {
      this.saving.set(false);
    }
  }

  protected openDepartment(u: CompanyUser) {
    this.errors.set({});
    this.deptValue.set(u.department?.id ?? null);
    this.deptTarget.set(u);
  }

  /** Spec 057 · CA-3, CA-4. */
  protected async saveDepartment() {
    const u = this.deptTarget();
    if (!u) return;
    this.saving.set(true);
    try {
      await firstValueFrom(this.api.updateUser(u.id, { department_id: this.deptValue() }));
      this.deptTarget.set(null);
      this.toast.success(`Departamento actualizado para ${u.name}.`);
      this.users.reload();
    } catch (e) {
      const err = toApiError(e);
      this.errors.set(err.fields);
      if (!Object.keys(err.fields).length) this.toast.error(err.message);
    } finally {
      this.saving.set(false);
    }
  }

  protected async toggleActive(u: CompanyUser) {
    try {
      await firstValueFrom(this.api.updateUser(u.id, { is_active: !u.is_active }));
      this.toast.success(u.is_active ? `${u.name} ya no tiene acceso.` : `${u.name} tiene acceso de nuevo.`);
      this.users.reload();
    } catch (e) {
      this.toast.error(toApiError(e).message);
    }
  }
}
