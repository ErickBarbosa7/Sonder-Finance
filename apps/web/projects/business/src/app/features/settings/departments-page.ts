import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { LucideNetwork, LucidePlus } from '@lucide/angular';
import { SdButton, SdCard, SdEmptyState, SdField, SdInput, SdModal, SdPageHeader, SdSkeleton, ToastService, toApiError, SdHelp, SdListControls, ListFilterState, parseListFilters, listFilterParams, applyListFilters } from 'ui';
import { Router } from '@angular/router';
import { Department, SettingsApi } from './settings.api';

@Component({
  selector: 'app-departments-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdListControls, SdHelp, FormsModule, SdPageHeader, SdCard, SdButton, SdSkeleton, SdEmptyState, SdModal, SdField, SdInput, LucideNetwork, LucidePlus],
  template: `
    <sd-page-header title="Departamentos" description="Áreas de tu empresa. Cada solicitud de compra pertenece a un departamento.">
      <sd-help topic="departments" />
      <button sdButton (click)="edit(null)"><svg lucidePlus size="16" aria-hidden="true"></svg> Nuevo departamento</button>
    </sd-page-header>

    @if (list.isLoading() && !list.hasValue()) {
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">@for (i of [1,2,3]; track i) { <sd-skeleton class="h-28 rounded-xl" /> }</div>
    } @else if ((list.value()?.data ?? []).length === 0) {
      <sd-card>
        <sd-empty-state title="Aún no tienes departamentos" description="Crea el primero para organizar las solicitudes por área.">
          <svg emptyIcon lucideNetwork size="22"></svg>
          <button sdButton (click)="edit(null)">Crear departamento</button>
        </sd-empty-state>
      </sd-card>
    } @else {
      <div class="mb-4 flex flex-wrap items-center gap-3">
        <sd-list-controls [state]="filterState()" [withDate]="false" (stateChange)="setFilters($event)" />
      </div>
      <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        @for (d of rows(); track d.id) {
          <li class="flex flex-col rounded-[var(--radius-card)] border border-slate-200 bg-white p-5">
            <div class="flex items-start gap-3">
              <span class="grid size-10 place-items-center rounded-full bg-violet-50 text-violet-600" aria-hidden="true"><svg lucideNetwork size="18"></svg></span>
              <div class="min-w-0 flex-1">
                <h2 class="truncate font-semibold text-navy-900">{{ d.name }}</h2>
                <p class="text-sm text-slate-500 tabular">{{ d.members_count ?? 0 }} {{ d.members_count === 1 ? 'persona' : 'personas' }}</p>
              </div>
            </div>
            <div class="mt-4 flex gap-2 border-t border-slate-100 pt-3">
              <button sdButton variant="ghost" size="sm" (click)="edit(d)">Renombrar</button>
              <button sdButton variant="ghost" size="sm" class="!text-danger-600" (click)="confirmDelete.set(d)">Eliminar</button>
            </div>
          </li>
        }
      </ul>
    }

    <sd-modal [title]="editing() ? 'Renombrar departamento' : 'Nuevo departamento'" [(open)]="formOpen">
      <form id="dep-form" (ngSubmit)="save()">
        <sd-field label="Nombre" for="dep-name" [error]="error()" [required]="true">
          <input sdInput id="dep-name" name="name" maxlength="80" [(ngModel)]="name" placeholder="Ej. Operaciones" />
        </sd-field>
      </form>
      <ng-container modalActions>
        <button sdButton variant="secondary" type="button" (click)="formOpen.set(false)">Cancelar</button>
        <button sdButton type="submit" form="dep-form" [loading]="saving()">Guardar</button>
      </ng-container>
    </sd-modal>

    <sd-modal title="¿Eliminar departamento?" [description]="'Se eliminará “' + (confirmDelete()?.name ?? '') + '”. Las personas quedarán sin departamento.'"
      [open]="!!confirmDelete()" (openChange)="!$event && confirmDelete.set(null)">
      <ng-container modalActions>
        <button sdButton variant="secondary" type="button" (click)="confirmDelete.set(null)">Cancelar</button>
        <button sdButton variant="danger" type="button" [loading]="saving()" (click)="remove()">Eliminar</button>
      </ng-container>
    </sd-modal>
  `,
})
export class DepartmentsPage {
  private readonly api = inject(SettingsApi);
  private readonly toast = inject(ToastService);
  protected readonly list = rxResource({ stream: () => this.api.departments() });
  /** Spec 044: orden persistido en la URL; sin fechas en esta lista. */
  readonly orden = input<string>();
  private readonly router = inject(Router);
  protected readonly filterState = computed(() => parseListFilters({ orden: this.orden() }));
  protected setFilters(s: ListFilterState) { void this.router.navigate([], { queryParams: listFilterParams(s), queryParamsHandling: 'merge' }); }
  protected readonly rows = computed(() => applyListFilters(this.list.value()?.data ?? [], this.filterState(), { date: () => null, seq: (d) => d.id, name: (d) => d.name }));

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Department | null>(null);
  protected readonly confirmDelete = signal<Department | null>(null);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected name = '';

  protected edit(d: Department | null) {
    this.editing.set(d);
    this.name = d?.name ?? '';
    this.error.set(null);
    this.formOpen.set(true);
  }

  protected async save() {
    if (!this.name.trim()) {
      this.error.set('Escribe un nombre.');
      return;
    }
    this.saving.set(true);
    try {
      const d = this.editing();
      await firstValueFrom(d ? this.api.renameDepartment(d.id, this.name.trim()) : this.api.createDepartment(this.name.trim()));
      this.formOpen.set(false);
      this.toast.success(d ? 'Departamento actualizado.' : 'Departamento creado.');
      this.list.reload();
    } catch (e) {
      const err = toApiError(e);
      this.error.set(err.fields['name'] ?? err.message);
    } finally {
      this.saving.set(false);
    }
  }

  protected async remove() {
    const d = this.confirmDelete();
    if (!d) return;
    this.saving.set(true);
    try {
      await firstValueFrom(this.api.deleteDepartment(d.id));
      this.toast.success('Departamento eliminado.');
      this.confirmDelete.set(null);
      this.list.reload();
    } catch (e) {
      this.toast.error(toApiError(e).message);
    } finally {
      this.saving.set(false);
    }
  }
}
