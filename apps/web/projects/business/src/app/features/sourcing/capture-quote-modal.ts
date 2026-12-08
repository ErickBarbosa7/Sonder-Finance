import { ChangeDetectionStrategy, Component, computed, inject, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { LucidePaperclip, LucideX } from '@lucide/angular';
import { MoneyPipe, SdButton, SdField, SdInput, SdModal, SdSelect, SdDatePicker, SelectOption, ToastService, toApiError, SdPaymentTerms, PAYMENT_TERMS } from 'ui';
import { ComparisonRow, SourcingApi } from './sourcing.api';

const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

/** Spec 012 · CA-2: compras anota la cotización que el proveedor le dio por fuera de Sonder. */
@Component({
  selector: 'app-capture-quote-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, SdPaymentTerms, SdModal, SdField, SdInput, SdButton, SdSelect, SdDatePicker, MoneyPipe, LucidePaperclip, LucideX],
  template: `
    <sd-modal [title]="'Capturar cotización de ' + (supplier()?.name ?? '')"
      description="Anota los precios que te dio por teléfono, correo o en persona. Competirá igual que las demás." [(open)]="open">
      <form id="capture-form" (ngSubmit)="save()" novalidate class="space-y-5">
        @if (late()) {
          <p class="rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-800">La fecha límite ya pasó. Puedes capturarla porque la solicitud sigue abierta.</p>
        }
        <sd-field label="¿Cómo te la dio?" for="cap-source" [required]="true">
          <sd-select inputId="cap-source" name="source" [(ngModel)]="source" [options]="sources" />
        </sd-field>

        <fieldset>
          <legend class="mb-2 text-sm font-medium text-slate-800">Precio unitario sin IVA <span class="text-danger-600" aria-hidden="true">*</span></legend>
          <div class="divide-y divide-slate-100 rounded-lg border border-slate-200">
            @for (row of rows(); track row.item_id) {
              <div class="flex items-center gap-3 px-3 py-2.5">
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-medium text-slate-800">{{ row.description }}</p>
                  <p class="text-xs text-slate-500 tabular">{{ +row.quantity }} {{ row.unit }}</p>
                </div>
                <label class="sr-only" [for]="'cap-p' + row.item_id">Precio de {{ row.description }}</label>
                <input sdInput class="!w-32 text-right tabular" type="number" min="0" max="99999999" step="0.01" [id]="'cap-p' + row.item_id" [name]="'p' + row.item_id"
                  [ngModel]="prices()[row.item_id]" (ngModelChange)="setPrice(row.item_id, $event)" placeholder="0.00" />
              </div>
            }
          </div>
          @if (err('items')) { <p class="mt-1.5 text-sm text-danger-600" role="alert">{{ err('items') }}</p> }
        </fieldset>

        <div class="grid gap-4 sm:grid-cols-2">
          <sd-field label="IVA" for="cap-tax" hint="Casi siempre es 16%.">
            <sd-select inputId="cap-tax" name="tax" [ngModel]="taxRate()" (ngModelChange)="taxRate.set(+$event)" [options]="iva" />
          </sd-field>
          <sd-field label="Días de entrega" for="cap-days" [required]="true" [error]="err('delivery_days')">
            <input sdInput id="cap-days" name="days" type="number" min="0" max="365" [(ngModel)]="days" />
          </sd-field>
          <sd-field label="Condiciones de pago" for="cap-terms" [required]="true" [error]="err('payment_terms')" hint="Si no está en la lista, elige Otro y escríbelas.">
            <sd-payment-terms inputId="cap-terms" name="terms" [invalid]="!!err('payment_terms')" [(ngModel)]="terms" />
          </sd-field>
          <sd-field label="Precio válido hasta" for="cap-valid" [required]="true" [error]="err('valid_until')">
            <sd-date-picker inputId="cap-valid" name="valid" [min]="today" [invalid]="!!err('valid_until')" [(ngModel)]="validUntil" />
          </sd-field>
        </div>

        <div>
          <p class="mb-1.5 text-sm font-medium text-slate-800">Cotización del proveedor <span class="font-normal text-slate-500">(opcional)</span></p>
          @if (file(); as f) {
            <div class="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <svg lucidePaperclip size="15" class="text-slate-400" aria-hidden="true"></svg>
              <span class="min-w-0 flex-1 truncate text-slate-700">{{ f.name }}</span>
              <button type="button" (click)="file.set(null)" aria-label="Quitar archivo" class="grid size-7 place-items-center rounded-md text-slate-400 hover:bg-slate-100"><svg lucideX size="14"></svg></button>
            </div>
          } @else {
            <label class="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-4 text-sm text-slate-600 hover:border-primary-500 hover:bg-primary-50/40">
              <svg lucidePaperclip size="15" aria-hidden="true"></svg> Adjuntar PDF o foto (máx. 10 MB)
              <input type="file" class="sr-only" accept="application/pdf,image/*" (change)="pick($event)" />
            </label>
          }
          @if (err('file')) { <p class="mt-1.5 text-sm text-danger-600" role="alert">{{ err('file') }}</p> }
        </div>

        <div class="flex justify-between rounded-lg bg-slate-50 px-4 py-3 text-sm">
          <span class="text-slate-600">Total con IVA</span><span class="tabular font-semibold text-navy-900">{{ total() | money }}</span>
        </div>
      </form>
      <ng-container modalActions>
        <button sdButton variant="secondary" type="button" (click)="open.set(false)">Cancelar</button>
        <button sdButton type="submit" form="capture-form" [loading]="saving()">Guardar cotización</button>
      </ng-container>
    </sd-modal>
  `,
})
export class CaptureQuoteModal {
  readonly open = model(false);
  readonly rfqId = input.required<number>();
  readonly supplier = input<{ id: number; name: string } | null>(null);
  readonly rows = input<ComparisonRow[]>([]);
  readonly late = input(false);
  readonly saved = output<void>();

  private readonly api = inject(SourcingApi);
  private readonly toast = inject(ToastService);

  protected readonly sources: SelectOption<string>[] = [
    { value: 'phone', label: 'Por teléfono' }, { value: 'whatsapp', label: 'Por WhatsApp' }, { value: 'email', label: 'Por correo' },
    { value: 'in_person', label: 'En persona' }, { value: 'other', label: 'Otro' },
  ];
  protected readonly iva: SelectOption<number>[] = [
    { value: 16, label: '16%', hint: 'Tasa general' }, { value: 8, label: '8%', hint: 'Zona fronteriza' }, { value: 0, label: '0%', hint: 'Exento o tasa cero' },
  ];
  protected readonly today = inDays(0);
  protected source = 'phone';
  protected days: number | null = 3;
  protected terms: string = PAYMENT_TERMS[0];
  protected validUntil = inDays(15);
  protected readonly taxRate = signal(16);
  protected readonly prices = signal<Record<number, number | null>>({});
  protected readonly file = signal<File | null>(null);
  protected readonly saving = signal(false);
  protected readonly errors = signal<Record<string, string>>({});
  protected readonly total = computed(() => {
    const sub = this.rows().reduce((s, r) => s + +r.quantity * (this.prices()[r.item_id] ?? 0), 0);
    return sub + Math.round(sub * this.taxRate()) / 100;
  });

  reset() {
    this.source = 'phone'; this.days = 3; this.terms = PAYMENT_TERMS[0]; this.validUntil = inDays(15);
    this.taxRate.set(16); this.prices.set({}); this.file.set(null); this.errors.set({});
  }

  protected err(f: string) { return this.errors()[f] ?? this.errors()[f + '.0'] ?? null; }
  protected setPrice(id: number, v: number | null) { this.prices.update((p) => ({ ...p, [id]: v === null || v === undefined ? null : +v })); }
  protected pick(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0] ?? null;
    if (f && f.size > 10 * 1024 * 1024) { this.errors.set({ file: 'El archivo no puede pesar más de 10 MB.' }); return; }
    this.file.set(f);
  }

  protected async save() {
    const s = this.supplier();
    if (!s) return;
    const local: Record<string, string> = {};
    if (this.rows().some((r) => !(this.prices()[r.item_id]! > 0))) local['items'] = 'Escribe un precio mayor a 0 para cada artículo.';
    if (this.days === null || this.days < 0) local['delivery_days'] = 'Escribe los días de entrega.';
    if (!this.terms.trim()) local['payment_terms'] = 'Escribe cómo se le paga.';
    if (!this.validUntil) local['valid_until'] = 'Elige la fecha.';
    this.errors.set(local);
    if (Object.keys(local).length) return;

    const body = new FormData();
    body.append('source', this.source);
    body.append('tax_rate', String(this.taxRate()));
    body.append('delivery_days', String(this.days));
    body.append('payment_terms', this.terms.trim());
    body.append('valid_until', this.validUntil);
    this.rows().forEach((r, i) => {
      body.append(`items[${i}][purchase_request_item_id]`, String(r.item_id));
      body.append(`items[${i}][unit_price]`, String(this.prices()[r.item_id]));
    });
    const f = this.file();
    if (f) body.append('file', f);

    this.saving.set(true);
    try {
      const res = await firstValueFrom(this.api.capture(this.rfqId(), s.id, body));
      this.toast.success(res.message);
      this.open.set(false);
      this.saved.emit();
    } catch (e) {
      const err = toApiError(e);
      this.errors.set(err.fields);
      if (!Object.keys(err.fields).length) this.toast.error(err.message);
    } finally {
      this.saving.set(false);
    }
  }
}
