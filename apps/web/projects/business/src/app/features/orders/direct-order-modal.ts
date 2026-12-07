import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MoneyPipe, SdButton, SdField, SdInput, SdModal, ToastService, toApiError, SdSelect, SelectOption, SupplierProfile } from 'ui';
import { SuppliersApi } from '../suppliers/suppliers.api';
import { OnboardSupplierModal } from '../suppliers/onboard-supplier-modal';
import { DirectOrderPayload, OrdersApi, PurchaseOrder } from './orders.api';

export interface DirectOrderItem { id: number; description: string; quantity: string; unit: string; estimated_unit_price: string | null; }

/** Compra directa: OC sin RFQ desde una solicitud aprobada (006 · CA-2). Spec 046: borrador sin proveedor y alta de proveedor al paso. */
@Component({
  selector: 'app-direct-order-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdSelect, FormsModule, OnboardSupplierModal, SdModal, SdButton, SdField, SdInput, MoneyPipe],
  template: `
    <sd-modal [title]="draft() ? 'Editar borrador' : 'Compra directa'" [description]="'Orden sin cotizaciones para ' + requestFolio()" [(open)]="open">
      <div class="space-y-4">
        @if (!suppliers.isLoading() && active().length === 0) {
          <p class="rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-800">Aún no tienes proveedores. Registra el primero o guarda la orden como borrador.</p>
        }
        <sd-field label="Proveedor" for="dsupplier" [error]="errors()['supplier_id']" hint="Opcional para guardar el borrador; obligatorio para emitir.">
          <sd-select inputId="dsupplier" [(ngModel)]="supplierId" [options]="supplierOptions()" placeholder="Elige un proveedor" empty="No tienes proveedores activos" [searchable]="active().length > 7" />
        </sd-field>
        <button type="button" class="-mt-2 text-sm font-medium text-primary-600 hover:underline" (click)="onboardOpen.set(true)">
          {{ active().length === 0 ? 'Registrar proveedor' : 'Registrar proveedor nuevo' }}
        </button>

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
        <button sdButton variant="ghost" type="button" (click)="open.set(false)">Cancelar</button>
        <button sdButton variant="secondary" type="button" [loading]="saving() === 'draft'" [disabled]="saving() !== null" (click)="submit(false)">Guardar borrador</button>
        <button sdButton type="button" [loading]="saving() === 'issue'" [disabled]="saving() !== null" (click)="submit(true)">Emitir orden de compra</button>
      </ng-container>
    </sd-modal>

    <app-onboard-supplier-modal [(open)]="onboardOpen" [categories]="categories.value()?.data ?? []" (saved)="onSupplierCreated($event)" />
  `,
})
export class DirectOrderModal {
  readonly requestId = input.required<number>();
  readonly requestFolio = input.required<string>();
  readonly items = input.required<DirectOrderItem[]>();
  readonly open = model(false);
  /** Spec 046 · CA-5: borrador que se edita; sin él, es una compra directa nueva. */
  readonly draft = input<PurchaseOrder | null>(null);
  /** Avisa que la orden se guardó o emitió, para que quien lo abrió recargue sus datos (navegar a la misma URL no recarga). */
  readonly saved = output<PurchaseOrder>();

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
  protected readonly saving = signal<'draft' | 'issue' | null>(null);
  protected readonly onboardOpen = signal(false);
  protected readonly categories = rxResource({ params: () => this.onboardOpen() || undefined, stream: () => this.suppliersApi.categories() });
  protected readonly errors = signal<Record<string, string>>({});
  protected supplierId: number | null = null;
  protected deliveryDays: number | null = null;
  protected paymentTerms = 'Contado contra entrega';

  protected readonly totals = computed(() => {
    const subtotal = this.items().reduce((s, i) => s + +i.quantity * (this.prices()[i.id] || 0), 0);
    return { subtotal, total: subtotal + Math.round(subtotal * this.taxRate()) / 100 };
  });

  protected setPrice(id: number, v: number | null) { this.prices.update((p) => ({ ...p, [id]: Number(v) || 0 })); }

  constructor() {
    // Al abrir un borrador se cargan sus datos; al abrir una compra nueva, el formulario parte limpio.
    effect(() => {
      if (!this.open()) return;
      const d = untracked(() => this.draft());
      untracked(() => this.fill(d));
    });
  }

  private fill(d: PurchaseOrder | null) {
    this.errors.set({});
    this.supplierId = d?.supplier?.id ?? null;
    this.taxRate.set(d ? +d.tax_rate : 16);
    this.deliveryDays = d?.delivery_days ?? null;
    this.paymentTerms = d?.payment_terms ?? 'Contado contra entrega';
    this.prices.set(Object.fromEntries((d?.items ?? []).filter((i) => i.purchase_request_item_id !== null).map((i) => [i.purchase_request_item_id!, +i.unit_price])));
  }

  /** Spec 046 · CA-3: el proveedor recién registrado queda elegido. */
  protected onSupplierCreated(s: SupplierProfile) {
    this.suppliers.reload();
    this.supplierId = s.id;
  }

  /** `issue`: emite la orden (exige proveedor). Sin `issue`: guarda borrador (proveedor opcional). */
  protected async submit(issue: boolean) {
    const missing = this.items().filter((i) => !(this.prices()[i.id] > 0));
    const errs: Record<string, string> = {};
    if (issue && !this.supplierId) errs['supplier_id'] = 'Elige un proveedor para emitir la orden.';
    if (missing.length) errs['items'] = `Falta el precio de: ${missing.map((m) => m.description).join(', ')}.`;
    if (!this.paymentTerms.trim()) errs['payment_terms'] = 'Escribe las condiciones de pago.';
    this.errors.set(errs);
    if (Object.keys(errs).length) return;

    const payload: DirectOrderPayload = {
      purchase_request_id: this.requestId(),
      supplier_id: this.supplierId,
      tax_rate: this.taxRate(),
      delivery_days: this.deliveryDays ?? null,
      payment_terms: this.paymentTerms.trim(),
      items: this.items().map((i) => ({ purchase_request_item_id: i.id, unit_price: this.prices()[i.id]! })),
    };
    this.saving.set(issue ? 'issue' : 'draft');
    try {
      const order = await this.persist(payload, issue);
      this.open.set(false);
      this.saved.emit(order);
      this.toast.success(issue ? `${order.folio} emitida y enviada al proveedor.` : 'Guardamos el borrador. Emítelo cuando tengas proveedor.');
      await this.router.navigate(['/ordenes', order.id]);
    } catch (e) {
      const err = toApiError(e);
      this.errors.set(err.fields);
      if (!Object.keys(err.fields).length) this.toast.error(err.message);
    } finally {
      this.saving.set(null);
    }
  }

  private async persist(payload: DirectOrderPayload, issue: boolean): Promise<PurchaseOrder> {
    const d = this.draft();
    if (!d) {
      const res = await firstValueFrom(issue ? this.api.direct(payload) : this.api.saveDraft(payload));
      return res.data;
    }
    const { purchase_request_id: _ignored, ...changes } = payload;
    const saved = await firstValueFrom(this.api.updateDraft(d.id, changes));
    return issue ? (await firstValueFrom(this.api.issueDraft(d.id, payload.supplier_id))).data : saved.data;
  }
}
