import { ChangeDetectionStrategy, Component, computed, inject, input, model, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MoneyPipe, SdButton, SdField, SdInput, SdModal, ToastService, toApiError, SdSelect, SelectOption } from 'ui';
import { SuppliersApi } from '../suppliers/suppliers.api';
import { OrdersApi } from './orders.api';

export interface DirectOrderItem { id: number; description: string; quantity: string; unit: string; estimated_unit_price: string | null; }

/** Compra directa: OC sin RFQ desde una solicitud aprobada (CA-2). */
@Component({
  selector: 'app-direct-order-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdSelect, FormsModule, RouterLink, SdModal, SdButton, SdField, SdInput, MoneyPipe],
  template: `
    <sd-modal title="Compra directa" [description]="'Orden sin cotizaciones para ' + requestFolio()" [(open)]="open">
      <div class="space-y-4">
        @if (!suppliers.isLoading() && active().length === 0) {
          <p class="rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-800">
            No tienes proveedores activos. <a routerLink="/proveedores" [queryParams]="{ vista: 'directory' }" class="font-semibold underline">Invita uno desde el directorio</a>.
          </p>
        }
        <sd-field label="Proveedor" for="dsupplier" [required]="true" [error]="errors()['supplier_id']" hint="Solo aparecen tus proveedores activos.">
          <sd-select inputId="dsupplier" [(ngModel)]="supplierId" [options]="supplierOptions()" placeholder="Elige un proveedor" empty="No tienes proveedores activos" [searchable]="active().length > 7" />
        </sd-field>

        <fieldset>
          <legend class="mb-2 text-sm font-medium text-slate-800">Precio unitario sin IVA <span class="text-danger-600" aria-hidden="true">*</span></legend>
          <div class="space-y-2">
            @for (i of items(); track i.id) {
              <div class="flex items-center gap-3">
                <label [for]="'dp' + i.id" class="min-w-0 flex-1 text-sm text-slate-700">{{ i.description }} <span class="text-xs text-slate-500 tabular">· {{ +i.quantity }} {{ i.unit }}</span></label>
                <input sdInput [id]="'dp' + i.id" type="number" min="0" max="99999999" step="0.01" class="!w-32 tabular" [ngModel]="prices()[i.id]" (ngModelChange)="setPrice(i.id, $event)" />
              </div>
            }
          </div>
          @if (errors()['items']) { <p class="mt-1.5 text-sm text-danger-600" role="alert">{{ errors()['items'] }}</p> }
        </fieldset>

        <div class="grid gap-3 sm:grid-cols-2">
          <sd-field label="IVA" for="dtax" hint="Casi siempre es 16%.">
            <sd-select inputId="dtax" [ngModel]="taxRate()" (ngModelChange)="taxRate.set(+$event)" [options]="ivaOptions" />
          </sd-field>
          <sd-field label="Días de entrega" for="ddays" hint="Opcional.">
            <input sdInput id="ddays" type="number" min="0" max="365" [(ngModel)]="deliveryDays" />
          </sd-field>
        </div>
        <sd-field label="Condiciones de pago" for="dterms" [required]="true" [error]="errors()['payment_terms']">
          <input sdInput id="dterms" maxlength="120" [(ngModel)]="paymentTerms" />
        </sd-field>

        <dl class="rounded-lg bg-slate-50 px-4 py-3 text-sm">
          <div class="flex justify-between"><dt class="text-slate-500">Subtotal</dt><dd class="tabular">{{ totals().subtotal | money }}</dd></div>
          <div class="flex justify-between font-semibold text-navy-900"><dt>Total con IVA</dt><dd class="tabular">{{ totals().total | money }}</dd></div>
        </dl>
      </div>
      <ng-container modalActions>
        <button sdButton variant="secondary" type="button" (click)="open.set(false)">Cancelar</button>
        <button sdButton type="button" [loading]="saving()" (click)="submit()">Emitir orden de compra</button>
      </ng-container>
    </sd-modal>
  `,
})
export class DirectOrderModal {
  readonly requestId = input.required<number>();
  readonly requestFolio = input.required<string>();
  readonly items = input.required<DirectOrderItem[]>();
  readonly open = model(false);

  private readonly suppliersApi = inject(SuppliersApi);
  private readonly api = inject(OrdersApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly suppliers = rxResource({ params: () => this.open() || undefined, stream: () => this.suppliersApi.mine() });
  protected readonly ivaOptions: SelectOption<number>[] = [{ value: 16, label: '16%', hint: 'Tasa general' }, { value: 8, label: '8%', hint: 'Zona fronteriza' }, { value: 0, label: '0%', hint: 'Exento o tasa cero' }];
  protected readonly supplierOptions = computed<SelectOption<number>[]>(() => this.active().map((s) => ({ value: s.id, label: s.name, hint: s.city })));
  protected readonly active = computed(() => (this.suppliers.value()?.data ?? []).filter((s) => s.link?.status === 'active'));
  protected readonly prices = signal<Record<number, number>>({});
  protected readonly taxRate = signal(16);
  protected readonly saving = signal(false);
  protected readonly errors = signal<Record<string, string>>({});
  protected supplierId: number | null = null;
  protected deliveryDays: number | null = null;
  protected paymentTerms = 'Contado contra entrega';

  protected readonly totals = computed(() => {
    const subtotal = this.items().reduce((s, i) => s + +i.quantity * (this.prices()[i.id] || 0), 0);
    return { subtotal, total: subtotal + Math.round(subtotal * this.taxRate()) / 100 };
  });

  protected setPrice(id: number, v: number | null) { this.prices.update((p) => ({ ...p, [id]: Number(v) || 0 })); }

  protected async submit() {
    const missing = this.items().filter((i) => !(this.prices()[i.id] > 0));
    const errs: Record<string, string> = {};
    if (!this.supplierId) errs['supplier_id'] = 'Elige un proveedor.';
    if (missing.length) errs['items'] = `Falta el precio de: ${missing.map((m) => m.description).join(', ')}.`;
    if (!this.paymentTerms.trim()) errs['payment_terms'] = 'Escribe las condiciones de pago.';
    this.errors.set(errs);
    if (Object.keys(errs).length) return;

    this.saving.set(true);
    try {
      const res = await firstValueFrom(this.api.direct({
        purchase_request_id: this.requestId(),
        supplier_id: this.supplierId!,
        tax_rate: this.taxRate(),
        delivery_days: this.deliveryDays ?? null,
        payment_terms: this.paymentTerms.trim(),
        items: this.items().map((i) => ({ purchase_request_item_id: i.id, unit_price: this.prices()[i.id]! })),
      }));
      this.open.set(false);
      this.toast.success(`${res.data.folio} emitida y enviada al proveedor.`);
      await this.router.navigate(['/ordenes', res.data.id]);
    } catch (e) {
      const err = toApiError(e);
      this.errors.set(err.fields);
      if (!Object.keys(err.fields).length) this.toast.error(err.message);
    } finally {
      this.saving.set(false);
    }
  }
}
