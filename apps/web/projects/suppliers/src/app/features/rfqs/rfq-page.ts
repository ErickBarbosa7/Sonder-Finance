import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { LucideCalendarClock, LucidePartyPopper, LucidePencil, LucideSend } from '@lucide/angular';
import { MoneyPipe, RelativePipe, SdButton, SdCard, SdDatePipe, SdDetailFrame, SdEmptyState, SdField, SdInput, SdModal, SdSkeleton, ToastService, toApiError, SdHelp, SdTerm, SdSelect, SdDatePicker, SelectOption, SdCharCount, onLiveChange, SdPaymentTerms, PAYMENT_TERMS } from 'ui';
import { STATE_CLASS, SupplierRfqsApi, noQuoteMessage, supplierRfqState } from './rfqs.api';
import { QuoteDraft, clearDraft, loadDraft, saveDraft } from './quote-draft';
import { buildSummary } from './quote-summary';


function inDays(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

@Component({
  selector: 'app-rfq-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdPaymentTerms, SdCharCount, SdSelect, SdDatePicker, SdTerm, SdHelp, FormsModule, RouterLink, SdCard, SdButton, SdDetailFrame, SdSkeleton, SdEmptyState, SdField, SdInput, SdModal, MoneyPipe, SdDatePipe, RelativePipe,
    LucideCalendarClock, LucideSend, LucidePartyPopper, LucidePencil],
  template: `
    <sd-detail-frame backLabel="Cotizaciones" backPath="/rfqs">
      <ng-container detailHeading>
        @if (res.isLoading() && !res.hasValue()) {
          <sd-skeleton class="h-7 w-72" />
        } @else if (r(); as r) {
          <p class="text-sm font-semibold text-slate-500">{{ r.company.name }} · {{ r.folio }}</p>
          <h1 class="mt-1 text-2xl font-semibold tracking-tight text-navy-900">{{ r.request.title }}</h1>
          <p class="mt-1 flex items-center gap-1 text-sm" [class]="canQuote() ? 'font-medium text-orange-600' : 'text-slate-500'">
            <svg lucideCalendarClock size="15" aria-hidden="true"></svg>
            {{ r.accepting_quotes ? 'Fecha límite ' + (r.due_at | sdDate: true) + ' (' + (r.due_at | relative) + ')' : 'Cerró el ' + (r.due_at | sdDate: true) }}
          </p>
        }
      </ng-container>
      <ng-container detailActions>
        @if (r(); as r) {
          <span [class]="'rounded-full px-3 py-1 text-sm font-semibold ring-1 ring-inset ' + stateCls()">{{ state().label }}</span>
          <sd-help topic="quote" />
        }
      </ng-container>

    @if (res.isLoading() && !res.hasValue()) {
      <sd-skeleton class="h-96 rounded-xl" />
    } @else if (res.error()) {
      <sd-card><sd-empty-state title="No encontramos esta solicitud" description="Puede que no te la hayan enviado a ti.">
        <a sdButton variant="secondary" routerLink="/rfqs">Volver</a>
      </sd-empty-state></sd-card>
    } @else if (r(); as r) {

      @if (r.quotation?.captured && canQuote()) {
        <div class="mb-6 rounded-[var(--radius-card)] border border-primary-200 bg-primary-50 px-5 py-4 text-sm text-primary-900">
          <strong>{{ r.company.name }} anotó tu cotización por ti</strong> con lo que les diste por teléfono o correo.
          Revisa que los precios sean correctos. Si cambias algo, envíala de nuevo y se actualizará.
        </div>
      }

      @if (draftRecovered() && editable()) {
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-primary-200 bg-primary-50 px-5 py-4 text-sm text-primary-900" role="status">
          <p><strong>Recuperamos tu borrador.</strong> Sigue donde lo dejaste; aún no se ha enviado nada.</p>
          <button sdButton type="button" variant="ghost" size="sm" (click)="discardDraft()">Descartar borrador</button>
        </div>
      }

      @if (r.quotation?.status === 'discarded') {
        <div class="mb-6 rounded-[var(--radius-card)] border border-slate-200 bg-white px-5 py-4 text-sm text-slate-700">
          <p><strong>No seleccionada.</strong> {{ r.company.name }} eligió otra propuesta esta vez. Gracias por participar.</p>
        </div>
      }

      @if (r.quotation?.status === 'withdrawn') {
        <div class="mb-6 rounded-[var(--radius-card)] border border-slate-200 bg-white px-5 py-4 text-sm text-slate-700">
          <p><strong>No pudiste surtir esta orden.</strong> Avisamos a {{ r.company.name }} y elegirá otra propuesta. Tu cotización ya no participa.</p>
        </div>
      }

      @if (r.quotation?.status === 'selected') {
        <div class="mb-6 flex items-center gap-3 rounded-[var(--radius-card)] bg-success-600 px-5 py-4 text-white">
          <svg lucidePartyPopper size="22" aria-hidden="true"></svg>
          <p><strong>{{ r.company.name }} eligió tu cotización.</strong> Pronto recibirás la orden de compra.</p>
        </div>
      }

      @if (r.notes || r.request.justification) {
        <sd-card class="mb-6" title="Indicaciones del cliente">
          @if (r.notes) { <p class="text-sm text-slate-700">{{ r.notes }}</p> }
          @if (r.request.justification) { <p class="mt-2 text-sm text-slate-500">{{ r.request.justification }}</p> }
          <p class="mt-2 text-sm text-slate-500">Lo necesitan el <strong class="text-slate-700">{{ r.request.needed_by | sdDate }}</strong>.</p>
        </sd-card>
      }

      <form (ngSubmit)="confirmOpen.set(true)" novalidate>
        <sd-card title="Artículos" [subtitle]="editable() ? 'Escribe tu precio unitario sin IVA para cada artículo y, si hace falta, una nota por artículo.' : ''" [padded]="false">
          <div class="overflow-x-auto pt-3">
            <table class="w-full min-w-[560px] text-sm">
              <thead><tr class="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th scope="col" class="px-4 py-3">Artículo</th><th scope="col" class="px-4 py-3 text-right">Cantidad</th>
                <th scope="col" class="px-4 py-3 text-right">Precio unitario</th><th scope="col" class="px-4 py-3 text-right">Importe</th>
              </tr></thead>
              <tbody>
                @for (item of r.request.items; track item.id) {
                  <tr class="border-t border-slate-100">
                    <td class="px-4 py-3 font-medium text-slate-800">
                      {{ item.description }}
                      @if (editable()) {
                        <label class="sr-only" [for]="'n' + item.id">Nota para {{ item.description }}</label>
                        <input sdInput [id]="'n' + item.id" [name]="'n' + item.id" type="text" maxlength="200" class="mt-2 text-sm font-normal"
                          placeholder="Marca, presentación o sustituto (opcional)"
                          [ngModel]="itemNotes()[item.id] ?? ''" (ngModelChange)="setItemNote(item.id, $event)" />
                      } @else if (quotedNote(item.id); as n) {
                        <p class="mt-1 text-sm font-normal text-slate-500">{{ n }}</p>
                      }
                    </td>
                    <td class="px-4 py-3 text-right tabular text-slate-600">{{ +item.quantity }} {{ item.unit }}</td>
                    <td class="px-4 py-3 text-right">
                      @if (editable()) {
                        <label class="sr-only" [for]="'p' + item.id">Precio de {{ item.description }}</label>
                        <div class="relative ml-auto w-36">
                          <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                          <input sdInput [id]="'p' + item.id" type="number" min="0" max="99999999" step="0.01" inputmode="decimal" class="pl-7 text-right tabular"
                            [ngModel]="prices()[item.id]" (ngModelChange)="setPrice(item.id, $event)" [name]="'p' + item.id"
                            [attr.aria-invalid]="submitted() && !(prices()[item.id] > 0)" />
                        </div>
                      } @else if (noQuote()) {
                        <span class="text-slate-400" aria-label="Sin cotización">—</span>
                      } @else {
                        <span class="tabular">{{ quotedPrice(item.id) | money }}</span>
                      }
                    </td>
                    <td class="px-4 py-3 text-right font-medium tabular">
                      @if (noQuote()) { <span class="font-normal text-slate-400" aria-label="Sin cotización">—</span> }
                      @else { {{ (+item.quantity * (editable() ? (prices()[item.id] || 0) : +quotedPrice(item.id))) | money }} }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          @if (noQuote()) {
            <p class="border-t border-slate-100 px-5 py-4 text-sm text-slate-600" role="status">{{ noQuoteText() }}</p>
          } @else {
          <dl class="ml-auto w-full max-w-xs space-y-1.5 border-t border-slate-100 px-5 py-4 text-sm">
            <div class="flex justify-between"><dt class="text-slate-500">Subtotal</dt><dd class="tabular">{{ totals().subtotal | money }}</dd></div>
            <div class="flex justify-between"><dt class="inline-flex items-center gap-1 text-slate-500">IVA {{ taxRate() }}% <sd-term term="iva" /></dt><dd class="tabular">{{ totals().tax | money }}</dd></div>
            <div class="flex justify-between border-t border-slate-200 pt-1.5 text-base font-semibold text-navy-900"><dt>Total</dt><dd class="tabular">{{ totals().total | money }}</dd></div>
          </dl>
          }
        </sd-card>

        @if (editable()) {
          <sd-card class="mt-6" title="Condiciones">
            <div class="grid gap-5 sm:grid-cols-2">
              <sd-field label="IVA" for="tax" hint="Casi siempre es 16%.">
                <sd-select inputId="tax" name="tax" [ngModel]="taxRate()" (ngModelChange)="taxRate.set(+$event); touch()" [options]="ivaOptions" />
              </sd-field>
              <sd-field label="Tiempo de entrega (días)" for="days" [required]="true" [error]="fieldErr('delivery_days')">
                <input sdInput id="days" name="days" type="number" min="0" max="365" [ngModel]="deliveryDays()" (ngModelChange)="deliveryDays.set($event); touch()" />
              </sd-field>
              <sd-field label="Condiciones de pago" for="terms" [required]="true" [error]="fieldErr('payment_terms')">
                <sd-payment-terms inputId="terms" name="terms" [invalid]="!!fieldErr('payment_terms')" [ngModel]="paymentTerms()" (ngModelChange)="paymentTerms.set($event); touch()" />
              </sd-field>
              <sd-field label="Vigencia de la cotización" for="valid" [required]="true" [error]="fieldErr('valid_until')">
                <sd-date-picker inputId="valid" name="valid" [invalid]="!!fieldErr('valid_until')" [ngModel]="validUntil()" (ngModelChange)="validUntil.set($event ?? ''); touch()" />
              </sd-field>
              <sd-field class="sm:col-span-2" label="Notas para el cliente" for="qnotes" hint="Opcional. Ej. flete incluido, marca, garantía.">
                <textarea sdInput id="qnotes" name="qnotes" rows="2" maxlength="1000" [ngModel]="notes()" (ngModelChange)="notes.set($event); touch()"></textarea>
                <sd-char-count [value]="notes()" [max]="1000" />
              </sd-field>
            </div>
          </sd-card>

          @if (formError()) { <p class="mt-4 rounded-lg bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">{{ formError() }}</p> }

          <div class="mt-6 flex flex-wrap justify-end gap-3">
            @if (editing()) {
              <button sdButton type="button" variant="ghost" (click)="cancelEdit()">Cancelar cambios</button>
            } @else {
              <button sdButton type="button" variant="ghost" (click)="declineOpen.set(true)">No puedo cotizar</button>
            }
            <button sdButton type="submit" size="lg"><svg lucideSend size="16" aria-hidden="true"></svg> Revisar y enviar</button>
          </div>
        } @else if (r.quotation; as q) {
          <sd-card class="mt-6" title="Tus condiciones">
            @if (q.revised_at) { <p class="mb-3 text-sm text-slate-500">Corregida el {{ q.revised_at | sdDate: true }}.</p> }
            <dl class="grid gap-4 text-sm sm:grid-cols-3">
              <div><dt class="text-slate-500">Entrega</dt><dd class="font-medium">{{ q.delivery_days }} días</dd></div>
              <div><dt class="text-slate-500">Pago</dt><dd class="font-medium">{{ q.payment_terms }}</dd></div>
              <div><dt class="inline-flex items-center gap-1 text-slate-500">Vigencia <sd-term term="vigencia" /></dt><dd class="font-medium">{{ q.valid_until | sdDate }}</dd></div>
            </dl>
            @if (q.notes) { <p class="mt-3 text-sm text-slate-600">“{{ q.notes }}”</p> }
            @if (q.can_revise) {
              <div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <p class="text-sm text-slate-500">Puedes corregir precios o condiciones hasta la fecha límite. {{ r.company.name }} verá que la corregiste.</p>
                <button sdButton type="button" variant="secondary" (click)="startEdit()"><svg lucidePencil size="16" aria-hidden="true"></svg> Corregir cotización</button>
              </div>
            }
          </sd-card>
        }
      </form>

      <sd-modal [title]="editing() ? 'Resumen de tu corrección' : 'Resumen de tu cotización'"
        [description]="'Revisa los datos antes de enviarlos a ' + r.company.name + '. Podrás corregirlos hasta la fecha límite.'" [(open)]="confirmOpen">
        <dl class="space-y-2 text-sm">
          @for (row of summary(); track row.label) {
            <div class="flex justify-between gap-4" [class]="row.strong ? 'border-t border-slate-200 pt-2 text-base font-semibold' : ''">
              <dt [class]="row.strong ? '' : 'text-slate-500'">{{ row.label }}</dt>
              <dd class="text-right" [class]="row.kind === 'money' ? 'tabular' : 'font-medium'">
                @switch (row.kind) {
                  @case ('money') { {{ +row.value | money }} }
                  @case ('date') { {{ $any(row.value) | sdDate }} }
                  @default { {{ row.value }} }
                }
              </dd>
            </div>
          }
        </dl>
        <ng-container modalActions>
          <button sdButton variant="secondary" type="button" (click)="confirmOpen.set(false)">Revisar</button>
          <button sdButton type="button" [loading]="busy()" (click)="submit()">{{ editing() ? 'Enviar corrección' : 'Enviar cotización' }}</button>
        </ng-container>
      </sd-modal>

      <sd-modal title="¿No puedes cotizar?" [description]="'Le avisaremos a ' + r.company.name + ' que no participarás en esta ocasión.'" [(open)]="declineOpen">
        <ng-container modalActions>
          <button sdButton variant="secondary" type="button" (click)="declineOpen.set(false)">Cancelar</button>
          <button sdButton variant="danger" type="button" [loading]="busy()" (click)="decline()">Declinar</button>
        </ng-container>
      </sd-modal>
    }
    </sd-detail-frame>
  `,
})
export class RfqPage {
  protected readonly ivaOptions: SelectOption<number>[] = [{ value: 16, label: '16%', hint: 'Tasa general' }, { value: 8, label: '8%', hint: 'Zona fronteriza' }, { value: 0, label: '0%', hint: 'Exento o tasa cero' }];
  readonly id = input.required<string>();
  private readonly api = inject(SupplierRfqsApi);
  private readonly toast = inject(ToastService);

  protected readonly res = rxResource({ params: () => Number(this.id()), stream: ({ params }) => this.api.get(params) });
  /** Spec 039: se actualiza con avisos nuevos. */
  private readonly live = onLiveChange(['rfq_', 'quotation_'], () => this.res.reload());
  protected readonly r = computed(() => this.res.value()?.data);
  protected readonly state = computed(() => supplierRfqState(this.r()!));
  protected readonly stateCls = computed(() => STATE_CLASS[this.state().tone]);
  protected readonly canQuote = computed(() => this.state().tone === 'action');
  /** 021 · CA-5: corrección voluntaria de una cotización ya enviada. */
  protected readonly editing = signal(false);
  protected readonly editable = computed(() => this.canQuote() || this.editing());
  /** Spec 060: sin cotización tuya y sin poder cotizar, no hay precios que mostrar (antes salía $0.00). */
  protected readonly noQuote = computed(() => !!this.r() && !this.r()!.quotation && !this.editable());
  protected readonly noQuoteText = computed(() => { const r = this.r(); return r ? noQuoteMessage(r, r.company.name) : ''; });

  protected readonly prices = signal<Record<number, number>>({});
  protected readonly itemNotes = signal<Record<number, string>>({});
  protected readonly taxRate = signal(16);
  protected readonly deliveryDays = signal<number | null>(3);
  protected readonly paymentTerms = signal<string>(PAYMENT_TERMS[1]);
  protected readonly validUntil = signal(inDays(15));
  protected readonly notes = signal('');

  protected readonly submitted = signal(false);
  protected readonly confirmOpen = signal(false);
  protected readonly declineOpen = signal(false);
  protected readonly busy = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string>>({});
  protected readonly draftRecovered = signal(false);
  private readonly dirty = signal(false);
  private loadedFor: number | null = null;

  protected readonly totals = computed(() => {
    const r = this.r();
    if (!r) return { subtotal: 0, tax: 0, total: 0 };
    if (r.quotation && !this.editable()) return { subtotal: +r.quotation.subtotal, tax: +r.quotation.tax, total: +r.quotation.total };
    const subtotal = r.request.items.reduce((s, i) => s + +i.quantity * (this.prices()[i.id] || 0), 0);
    const tax = Math.round(subtotal * this.taxRate()) / 100;
    return { subtotal, tax, total: subtotal + tax };
  });

  protected readonly summary = computed(() => buildSummary({
    ...this.totals(), taxRate: this.taxRate(), deliveryDays: this.deliveryDays(), paymentTerms: this.paymentTerms(), validUntil: this.validUntil(),
  }));

  constructor() {
    effect(() => {
      const r = this.r();
      if (!r || this.loadedFor === r.id) return;
      this.loadedFor = r.id;
      const q = r.quotation;
      if (q) this.taxRate.set(+q.tax_rate);
      if (q?.captured) this.prefill(); // 012 · CA-5: precarga lo que capturó el cliente para que solo corrija.
      if (this.canQuote()) { // 021 · CA-2: recupera el borrador guardado en este dispositivo.
        const d = loadDraft(r.id);
        if (d) { this.applyDraft(d); this.draftRecovered.set(true); }
      }
    });
    effect(() => { // 021 · CA-2: guarda el borrador mientras se edita.
      const r = this.r();
      const draft = this.currentDraft();
      if (r && this.editable() && this.dirty()) saveDraft(r.id, draft);
    });
  }

  private currentDraft(): QuoteDraft {
    return {
      prices: this.prices(), itemNotes: this.itemNotes(), taxRate: this.taxRate(), deliveryDays: this.deliveryDays(),
      paymentTerms: this.paymentTerms(), validUntil: this.validUntil(), notes: this.notes(),
    };
  }

  private applyDraft(d: QuoteDraft) {
    this.prices.set(d.prices); this.itemNotes.set(d.itemNotes); this.taxRate.set(d.taxRate);
    this.deliveryDays.set(d.deliveryDays); this.paymentTerms.set(d.paymentTerms); this.validUntil.set(d.validUntil); this.notes.set(d.notes);
  }

  private prefill() {
    const q = this.r()?.quotation;
    if (!q) return;
    this.prices.set(Object.fromEntries(q.items.map((i) => [i.purchase_request_item_id, +i.unit_price])));
    this.itemNotes.set(Object.fromEntries(q.items.filter((i) => i.notes).map((i) => [i.purchase_request_item_id, i.notes!])));
    this.taxRate.set(+q.tax_rate);
    this.deliveryDays.set(q.delivery_days);
    this.paymentTerms.set(q.payment_terms);
    this.validUntil.set(q.valid_until);
    this.notes.set(q.notes ?? '');
  }

  protected touch() { this.dirty.set(true); }

  protected startEdit() { this.prefill(); this.dirty.set(false); this.serverErrors.set({}); this.formError.set(null); this.editing.set(true); }
  protected cancelEdit() { this.editing.set(false); this.dirty.set(false); const id = this.r()?.id; if (id) clearDraft(id); }

  protected discardDraft() {
    const r = this.r();
    if (r) clearDraft(r.id);
    this.dirty.set(false);
    this.draftRecovered.set(false);
    this.prices.set({}); this.itemNotes.set({}); this.taxRate.set(16); this.deliveryDays.set(3);
    this.paymentTerms.set(PAYMENT_TERMS[1]); this.validUntil.set(inDays(15)); this.notes.set('');
    if (r?.quotation?.captured) this.prefill();
  }

  protected setPrice(id: number, v: number | null) { this.prices.update((p) => ({ ...p, [id]: Number(v) || 0 })); this.touch(); }
  protected setItemNote(id: number, v: string) { this.itemNotes.update((n) => ({ ...n, [id]: v })); this.touch(); }
  protected quotedNote(itemId: number) { return this.r()?.quotation?.items.find((i) => i.purchase_request_item_id === itemId)?.notes ?? null; }
  protected quotedPrice(itemId: number) { return this.r()?.quotation?.items.find((i) => i.purchase_request_item_id === itemId)?.unit_price ?? '0'; }
  protected fieldErr(k: string) { return this.serverErrors()[k] ?? null; }

  protected async submit() {
    const r = this.r();
    if (!r) return;
    this.submitted.set(true);
    const missing = r.request.items.filter((i) => !(this.prices()[i.id] > 0));
    if (missing.length) {
      this.confirmOpen.set(false);
      this.formError.set(`Falta el precio de: ${missing.map((m) => m.description).join(', ')}.`);
      return;
    }
    this.formError.set(null);
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.submit(r.id, {
        tax_rate: this.taxRate(),
        delivery_days: Number(this.deliveryDays() ?? 0),
        payment_terms: this.paymentTerms().trim(),
        valid_until: this.validUntil(),
        notes: this.notes().trim() || undefined,
        items: r.request.items.map((i) => ({
          purchase_request_item_id: i.id, unit_price: this.prices()[i.id]!, notes: this.itemNotes()[i.id]?.trim() || undefined,
        })),
      }));
      const wasEditing = this.editing();
      clearDraft(r.id);
      this.dirty.set(false);
      this.draftRecovered.set(false);
      this.editing.set(false);
      this.confirmOpen.set(false);
      this.toast.success(wasEditing ? `Corrección enviada a ${r.company.name}.` : `Cotización enviada a ${r.company.name}. Te avisaremos el resultado.`);
      this.res.reload();
    } catch (e) {
      const err = toApiError(e);
      this.confirmOpen.set(false);
      this.serverErrors.set(err.fields);
      this.formError.set(Object.keys(err.fields).length ? 'Revisa los campos marcados.' : err.message);
    } finally {
      this.busy.set(false);
    }
  }

  protected async decline() {
    const r = this.r();
    if (!r) return;
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.decline(r.id));
      this.declineOpen.set(false);
      this.toast.info('Avisamos al cliente que no participarás.');
      this.res.reload();
    } catch (e) {
      this.toast.error(toApiError(e).message);
    } finally {
      this.busy.set(false);
    }
  }
}
