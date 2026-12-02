import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { LucideBuilding2, LucideMapPin, LucideSend } from '@lucide/angular';
import { SdButton, SdEmptyState, SdField, SdInput, SdListToolbar, SdModal, SdRecordList, SdRecordRow, SdSelect, SdSkeleton, SelectOption, ToastService, toApiError } from 'ui';
import { MESSAGE_LIMIT, companyAction } from './connection-state';
import { DirectoryCompany, PortalApi } from './portal.api';

/** Spec 028 · CA-2, CA-3: empresas visibles y botón para pedir conexión. */
@Component({
  selector: 'app-discover-companies',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, SdButton, SdEmptyState, SdField, SdInput, SdListToolbar, SdModal, SdRecordList, SdRecordRow, SdSelect, SdSkeleton, LucideBuilding2, LucideMapPin, LucideSend],
  template: `
    <sd-list-toolbar [(search)]="query" [count]="list.hasValue() ? items().length : undefined" countLabel="empresas"
      searchPlaceholder="Nombre o ciudad…" searchLabel="Buscar empresas">
      <label toolbarFilters class="w-56">
        <span class="sr-only">Categoría que compran</span>
        <sd-select inputId="company-category" [ngModel]="category()" (ngModelChange)="category.set($event)" [options]="categoryOptions()" />
      </label>
    </sd-list-toolbar>

    @if (list.isLoading() && !list.hasValue()) {
      <div class="space-y-px overflow-hidden rounded-[var(--radius-card)] border border-slate-200">
        @for (i of [1,2,3]; track i) { <sd-skeleton class="h-[72px] rounded-none" /> }
      </div>
    } @else if (items().length === 0) {
      <sd-empty-state title="No encontramos empresas" [description]="query() || category() ? 'Prueba con otra búsqueda o categoría.' : 'Todavía ninguna empresa se hizo visible. Cuando lo hagan, las verás aquí.'">
        <svg emptyIcon lucideBuilding2 size="22"></svg>
      </sd-empty-state>
    } @else {
      <sd-record-list>
        @for (c of items(); track c.id) {
          @let a = action(c);
          <sd-record-row [icon]="buildingIcon" [title]="c.name" [meta]="c.description ?? ''">
            <span rowMeta class="flex flex-wrap items-center gap-x-3 gap-y-1">
              @if (c.city) { <span class="inline-flex items-center gap-1"><svg lucideMapPin size="13" aria-hidden="true"></svg>{{ c.city }}</span> }
              <span>Compra: {{ labels(c) }}</span>
            </span>
            <div rowTrailing class="flex items-center gap-2">
              @if (a.canRequest) {
                <button sdButton size="sm" type="button" (click)="open(c)"><svg lucideSend size="14" aria-hidden="true"></svg> Pedir conexión</button>
              } @else {
                <span class="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-300" [title]="a.hint ?? ''">{{ a.label }}</span>
              }
            </div>
          </sd-record-row>
        }
      </sd-record-list>
    }

    <sd-modal [title]="'Pedir conexión a ' + (target()?.name ?? '')" description="La empresa verá tu perfil y este mensaje. Si te acepta, podrá pedirte cotizaciones." [open]="!!target()" (openChange)="!$event && target.set(null)">
      <sd-field label="Mensaje (opcional)" for="request-message" [hint]="message().length + ' / ' + limit">
        <textarea sdInput id="request-message" rows="4" [maxLength]="limit" [ngModel]="message()" (ngModelChange)="message.set($event)"
          placeholder="Cuéntales qué vendes y por qué podrías servirles."></textarea>
      </sd-field>
      <ng-container modalActions>
        <button sdButton variant="secondary" type="button" (click)="target.set(null)">Cancelar</button>
        <button sdButton type="button" [loading]="busy()" (click)="send()">Enviar solicitud</button>
      </ng-container>
    </sd-modal>
  `,
})
export class DiscoverCompanies {
  protected readonly buildingIcon = LucideBuilding2;
  protected readonly limit = MESSAGE_LIMIT;
  protected readonly action = companyAction;
  private readonly api = inject(PortalApi);
  private readonly toast = inject(ToastService);
  readonly sent = output<void>();

  protected readonly query = signal('');
  protected readonly category = signal('');
  protected readonly categories = rxResource({ stream: () => this.api.categories() });
  protected readonly categoryOptions = computed<SelectOption<string>[]>(() => [
    { value: '', label: 'Todas las categorías' },
    ...(this.categories.value()?.data ?? []).map((c) => ({ value: c.value, label: c.label })),
  ]);
  protected readonly list = rxResource({
    params: () => ({ q: this.query().trim(), c: this.category() }),
    stream: ({ params }) => this.api.companyDirectory(params.q, params.c),
  });
  protected readonly items = computed(() => this.list.value()?.data ?? []);

  protected readonly target = signal<DirectoryCompany | null>(null);
  protected readonly message = signal('');
  protected readonly busy = signal(false);

  protected labels(c: DirectoryCompany) { return c.categories.map((x) => x.label).join(', ') || 'Sin especificar'; }
  protected open(c: DirectoryCompany) { this.message.set(''); this.target.set(c); }

  protected async send() {
    const c = this.target();
    if (!c) return;
    this.busy.set(true);
    try {
      const res = await firstValueFrom(this.api.requestConnection(c.id, this.message()));
      this.toast.success(res.message);
      this.target.set(null);
      this.list.reload();
      this.sent.emit();
    } catch (e) {
      const err = toApiError(e);
      this.toast.error(err.fields['company'] ?? err.fields['message'] ?? err.message);
      this.list.reload();
    } finally {
      this.busy.set(false);
    }
  }
}
