import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { LucideBuilding2, LucidePlus, LucideSearch } from '@lucide/angular';
import {
  AuthStore, SdButton, SdCard, SdEmptyState, SdInput, SdPageHeader, SdSegmented, SdSkeleton, SupplierProfile, ToastService, toApiError, SdHelp, SdSelect, SelectOption, SdModal, onLiveChange,
  SdListControls, SdPagination, pageSlice, ListFilterState, DEFAULT_LIST_FILTERS, parseListFilters, listFilterParams, applyListFilters, SdTempPasswordModal } from 'ui';
import { OnboardSupplierModal } from './onboard-supplier-modal';
import { SupplierCard } from './supplier-card';
import { SupplierRequests } from './supplier-requests';
import { SuppliersApi } from './suppliers.api';

@Component({
  selector: 'app-suppliers-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdListControls, SdPagination, SdModal, SdSelect, FormsModule, SdHelp, SdPageHeader, SdSegmented, SdCard, SdEmptyState, SdSkeleton, SdInput, SdButton, SupplierCard, SupplierRequests, OnboardSupplierModal, SdTempPasswordModal, LucideSearch, LucideBuilding2, LucidePlus],
  template: `
    <sd-page-header title="Proveedores" description="Tus proveedores y el directorio de Sonder para encontrar nuevos.">
      <sd-help topic="suppliers" />
      @if (canInvite()) {
        <button sdButton (click)="openOnboard()"><svg lucidePlus size="16" aria-hidden="true"></svg> Nuevo proveedor</button>
      }
    </sd-page-header>

    <sd-segmented class="mb-5" [options]="tabs()" [value]="tab()" (valueChange)="go({ vista: $event === 'mine' ? null : $event === 'requests' ? 'solicitudes' : $event, q: null, categoria: null, orden: null, fecha: null, desde: null, hasta: null })" />

    @if (tab() === 'mine' && (mine.value()?.data?.length ?? 0) > 0) {
      <div class="mb-5 flex flex-wrap items-center gap-3">
        <label class="w-full max-w-xs">
          <span class="sr-only">Categoría</span>
          <sd-select inputId="mine-category-filter" [ngModel]="categoria() ?? ''" (ngModelChange)="go({ categoria: $event || null })" [options]="categoryOptions()" />
        </label>
        <sd-list-controls [state]="filterState()" (stateChange)="go(listParams($event))" />
      </div>
    }

    @if (tab() === 'directory') {
      <div class="mb-5 flex flex-wrap gap-3">
        <label class="relative w-full max-w-sm">
          <span class="sr-only">Buscar proveedor</span>
          <svg lucideSearch size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true"></svg>
          <input sdInput type="search" maxlength="100" class="pl-9" placeholder="Nombre, razón social o ciudad" [value]="q() ?? ''" (input)="draft.set($any($event.target).value)" />
        </label>
        <label class="w-full max-w-xs">
          <span class="sr-only">Categoría</span>
          <sd-select inputId="category-filter" [ngModel]="categoria() ?? ''" (ngModelChange)="go({ categoria: $event || null })" [options]="categoryOptions()" />
        </label>
      </div>
    }

    @if (tab() === 'requests') {
      <app-supplier-requests [canRespond]="canInvite()" (answered)="mine.reload(); directory.reload(); requests.reload()" />
    } @else if (loading()) {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">@for (i of [1,2,3]; track i) { <sd-skeleton class="h-52 rounded-xl" /> }</div>
    } @else if (list().length === 0) {
      <sd-card>
        @if (tab() === 'mine' && (hasListFilters() || categoria())) {
          <sd-empty-state title="Sin resultados con estos filtros" description="Cambia la categoría, el orden o el rango de fechas.">
            <button sdButton variant="secondary" (click)="go({ ...listParams(clearState), categoria: null })">Limpiar filtros</button>
          </sd-empty-state>
        } @else if (tab() === 'mine') {
          <sd-empty-state title="Aún no tienes proveedores" description="Agrega a los proveedores con los que ya trabajas o búscalos en el directorio de Sonder.">
            <svg emptyIcon lucideBuilding2 size="22"></svg>
            <div class="flex flex-wrap items-center justify-center gap-3">
              @if (canInvite()) { <button sdButton (click)="openOnboard()">Nuevo proveedor</button> }
              <button sdButton variant="secondary" (click)="go({ vista: 'directory' })">Explorar directorio</button>
            </div>
          </sd-empty-state>
        } @else {
          <sd-empty-state title="Sin resultados" description="Prueba con otra búsqueda o categoría."><svg emptyIcon lucideSearch size="22"></svg></sd-empty-state>
        }
      </sd-card>
    } @else {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        @for (s of pageRows(); track s.id) {
          <app-supplier-card [supplier]="s" [canInvite]="canInvite()" [busy]="inviting() === s.id" (invite)="invite($event)" (resend)="resend($event)" (assignPassword)="openPassword($event)" (edit)="openEdit($event)" (remove)="removing.set($event)" />
        }
      </div>
      @if (pager(); as p) {
        <sd-pagination class="mt-4 rounded-xl border border-slate-200 bg-white" [page]="p.page" [total]="p.total" [perPage]="p.perPage" label="proveedores" (pageChange)="go({ pagina: $event > 1 ? '' + $event : null })" />
      }
    }

    <sd-modal title="¿Quitar de tus proveedores?" [open]="!!removing()" (openChange)="!$event && removing.set(null)"
      [description]="'Ya no podrás pedirle cotizaciones a ' + (removing()?.name ?? '') + '. Su historial se conserva y puedes volver a agregarlo desde el directorio.'">
      <ng-container modalActions>
        <button sdButton variant="secondary" type="button" (click)="removing.set(null)">Cancelar</button>
        <button sdButton variant="danger" type="button" [loading]="inviting() !== null" (click)="confirmRemove()">Quitar</button>
      </ng-container>
    </sd-modal>

    <app-onboard-supplier-modal [(open)]="onboardOpen" [categories]="categories.value()?.data ?? []" (saved)="mine.reload(); directory.reload()" (delivered)="onDelivered($event)" />
    <sd-temp-password-modal [open]="passwordOpen()" (openChange)="onPasswordOpen($event)" [name]="passwordTarget()?.contact_name ?? passwordTarget()?.name ?? ''" [saving]="savingPassword()" [issued]="issued()" (confirm)="assignPassword($event)" />
  `,
})
export class SuppliersPage {
  readonly vista = input<string>();
  /** Avisos antiguos ya guardados enlazaban con `?tab=`. */
  readonly tabLegacy = input<string>(undefined, { alias: 'tab' });
  readonly q = input<string>();
  readonly pagina = input<string>();
  readonly categoria = input<string>();
  readonly orden = input<string>();
  readonly fecha = input<string>();
  readonly desde = input<string>();
  readonly hasta = input<string>();
  /** Spec 044: orden y fecha persistidos en la URL. */
  protected readonly filterState = computed(() => parseListFilters({ orden: this.orden(), fecha: this.fecha(), desde: this.desde(), hasta: this.hasta() }));
  protected readonly hasListFilters = computed(() => this.filterState().sort !== 'recent' || !!this.filterState().range);
  protected readonly clearState = DEFAULT_LIST_FILTERS;

  private readonly api = inject(SuppliersApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthStore);

  private readonly view = computed(() => this.vista() ?? this.tabLegacy());
  protected readonly tab = computed(() => (this.view() === 'directory' ? 'directory' : this.view() === 'solicitudes' ? 'requests' : 'mine'));
  protected readonly canInvite = computed(() => this.auth.hasAnyRole('admin', 'buyer'));
  protected readonly categories = rxResource({ stream: () => this.api.categories() });
  protected readonly categoryOptions = computed<SelectOption<string>[]>(() => [
    { value: '', label: 'Todas las categorías' },
    ...(this.categories.value()?.data ?? []).map((c) => ({ value: c.value, label: c.label })),
  ]);
  protected readonly mine = rxResource({ stream: () => this.api.mine() });
  protected readonly directory = rxResource({
    params: () => (this.tab() === 'directory' ? { q: this.q() ?? '', c: this.categoria() ?? '', page: this.page() } : undefined),
    stream: ({ params }) => this.api.directory(params.q, params.c, params.page),
  });
  protected readonly tabs = computed(() => [
    { value: 'mine', label: 'Mis proveedores', count: this.mine.value()?.data.length },
    { value: 'requests', label: 'Solicitudes', count: this.requests.value()?.data.length },
    { value: 'directory', label: 'Directorio Sonder' },
  ]);
  protected readonly requests = rxResource({ stream: () => this.api.requests() });
  private readonly page = computed(() => Number(this.pagina() ?? 1) || 1);
  private static readonly PER_PAGE = 24;
  /** Directorio: la página viene del API. Mis proveedores: se carga completo y se parte aquí. */
  protected readonly pageRows = computed(() => (this.tab() === 'mine' ? pageSlice(this.list(), this.page(), SuppliersPage.PER_PAGE) : this.list()));
  protected readonly pager = computed(() => {
    if (this.tab() === 'mine') return { page: this.page(), total: this.list().length, perPage: SuppliersPage.PER_PAGE };
    const m = this.directory.value()?.meta;
    return m ? { page: m.current_page, total: m.total, perPage: m.per_page } : null;
  });
  protected readonly list = computed<SupplierProfile[]>(() =>
    this.tab() === 'mine' ? this.mineFiltered() : this.directory.value()?.data ?? [],
  );
  /** Spec 044: "Mis proveedores" se carga completa; orden, fecha de alta y categoría en el cliente. */
  private readonly mineFiltered = computed(() => {
    const cat = this.categoria();
    const rows = (this.mine.value()?.data ?? []).filter((s) => !cat || s.categories.some((c) => c.value === cat));
    return applyListFilters(rows, this.filterState(), { date: (s) => s.link?.responded_at ?? s.link?.invited_at, name: (s) => s.name });
  });
  protected readonly loading = computed(() =>
    this.tab() === 'mine' ? this.mine.isLoading() && !this.mine.hasValue() : this.directory.isLoading() && !this.directory.hasValue(),
  );
  protected readonly inviting = signal<number | null>(null);
  protected readonly onboardOpen = signal(false);

  /** Spec 053: acceso del contacto sin depender del correo. */
  protected readonly passwordOpen = signal(false);
  protected readonly passwordTarget = signal<SupplierProfile | null>(null);
  protected readonly issued = signal<string | null>(null);
  protected readonly savingPassword = signal(false);

  protected openPassword(s: SupplierProfile) {
    this.issued.set(null);
    this.passwordTarget.set(s);
    this.passwordOpen.set(true);
  }

  protected onDelivered(e: { supplier: SupplierProfile; password: string }) {
    this.passwordTarget.set(e.supplier);
    this.issued.set(e.password);
    this.passwordOpen.set(true);
  }

  protected onPasswordOpen(open: boolean) {
    this.passwordOpen.set(open);
    if (!open) {
      this.passwordTarget.set(null);
      this.issued.set(null);
      this.mine.reload();
    }
  }

  protected async assignPassword(typed: string | null) {
    const s = this.passwordTarget();
    if (!s) return;
    this.savingPassword.set(true);
    try {
      const res = await firstValueFrom(this.api.assignPassword(s.id, typed));
      if (res.password) this.issued.set(res.password);
      else { this.toast.success('El contacto ya puede entrar con la contraseña que escribiste.'); this.onPasswordOpen(false); }
    } catch (e) {
      this.toast.error(toApiError(e).message);
    } finally {
      this.savingPassword.set(false);
    }
  }
  private readonly onboardModal = viewChild.required(OnboardSupplierModal);
  protected readonly draft = signal<string | null>(null);

  /** Spec 039: se actualiza con avisos nuevos. */
  private readonly requestsList = viewChild(SupplierRequests);
  /** Spec 062: `connection_*` avisa de solicitudes nuevas o respondidas; el contador de Solicitudes debe seguirlas. */
  private readonly live = onLiveChange(['supplier_', 'connection_'], () => {
    this.mine.reload();
    this.directory.reload();
    this.requests.reload();
    this.requestsList()?.list.reload();
  });
  constructor() {
    let t: ReturnType<typeof setTimeout> | undefined;
    effect(() => {
      const d = this.draft();
      if (d === null) return;
      clearTimeout(t);
      t = setTimeout(() => this.go({ q: d || null }), 300);
    });
  }

  protected listParams(s: ListFilterState) { return listFilterParams(s); }

  protected go(params: Record<string, string | null>) {
    void this.router.navigate([], { queryParams: { pagina: null, ...params }, queryParamsHandling: 'merge' });
  }

  protected readonly removing = signal<SupplierProfile | null>(null);

  protected openEdit(s: SupplierProfile) {
    this.onboardModal().load(s);
    this.onboardOpen.set(true);
  }

  protected async confirmRemove() {
    const s = this.removing();
    if (!s) return;
    this.inviting.set(s.id);
    try {
      const res = await firstValueFrom(this.api.remove(s.id));
      this.toast.success(res.message);
      this.removing.set(null);
      this.mine.reload();
      this.directory.reload();
    } catch (e) {
      this.toast.error(toApiError(e).message);
    } finally {
      this.inviting.set(null);
    }
  }

  protected openOnboard() {
    this.onboardModal().reset();
    this.onboardOpen.set(true);
  }

  protected async resend(s: SupplierProfile) {
    this.inviting.set(s.id);
    try {
      const res = await firstValueFrom(this.api.resendInvite(s.id));
      this.toast.success(res.message);
    } catch (e) {
      const err = toApiError(e);
      this.toast.error(err.fields['supplier'] ?? err.message);
    } finally {
      this.inviting.set(null);
    }
  }

  protected async invite(s: SupplierProfile) {
    this.inviting.set(s.id);
    try {
      const res = await firstValueFrom(this.api.invite(s.id));
      this.toast.success(`${res.message} Te avisaremos cuando responda.`);
      this.directory.reload();
      this.mine.reload();
    } catch (e) {
      const err = toApiError(e);
      this.toast.error(err.fields['supplier'] ?? err.message);
    } finally {
      this.inviting.set(null);
    }
  }
}
