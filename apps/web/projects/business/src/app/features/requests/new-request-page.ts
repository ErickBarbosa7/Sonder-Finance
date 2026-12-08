import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { LucideArrowLeft, LucidePlus, LucideTrash2 } from '@lucide/angular';
import { AuthStore, MoneyPipe, PRIORITY_LABELS, Priority, SdButton, SdCard, SdField, SdHelp, SdInput, SdPageHeader, ToastService, toApiError, SdSelect, SdDatePicker, SelectOption, SdCharCount , UNITS, DEFAULT_UNIT, quantityStep, unitQuantityError } from 'ui';
import { RequestsApi } from './requests.api';

interface ItemDraft { description: string; quantity: number | null; unit: string; price: number | null; }


/** Spec 015: compras o admin capturan una solicitud que les pidieron por fuera de la app. */
@Component({
  selector: 'app-new-request-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdCharCount, SdSelect, SdDatePicker, FormsModule, RouterLink, SdPageHeader, SdHelp, SdCard, SdField, SdInput, SdButton, MoneyPipe, LucideArrowLeft, LucidePlus, LucideTrash2],
  template: `
    <a routerLink="/solicitudes" class="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
      <svg lucideArrowLeft size="16" aria-hidden="true"></svg> Solicitudes
    </a>
    <sd-page-header title="Nueva solicitud" description="Anota lo que te pidieron. Un administrador la aprobará antes de cotizar.">
      <sd-help topic="new_request" />
    </sd-page-header>

    <form (ngSubmit)="save()" novalidate class="max-w-3xl space-y-6">
      <sd-card title="¿Quién lo pidió?">
        <div class="space-y-3">
          <label class="flex items-center gap-3 text-sm text-slate-700">
            <input type="radio" name="who" [checked]="who() === 'me'" (change)="who.set('me')" /> Yo
          </label>
          <label class="flex items-center gap-3 text-sm text-slate-700">
            <input type="radio" name="who" [checked]="who() === 'user'" (change)="who.set('user')" /> Alguien de la empresa
          </label>
          @if (who() === 'user') {
            <sd-field class="ml-7 block" label="Persona" for="requester" [error]="err('requester_id')">
              <sd-select inputId="requester" name="requester" [(ngModel)]="requesterId" [options]="peopleOptions()" placeholder="Elige a la persona"
                [searchable]="others().length > 7" [invalid]="!!err('requester_id')" empty="No hay más personas activas" />
            </sd-field>
          }
          <label class="flex items-center gap-3 text-sm text-slate-700">
            <input type="radio" name="who" [checked]="who() === 'other'" (change)="who.set('other')" /> Otra persona (escribir nombre)
          </label>
          @if (who() === 'other') {
            <sd-field class="ml-7 block" label="Nombre y cómo te lo pidió" for="requester-name" [error]="err('requester_name')" hint="Ej. Gerente de cocina, por teléfono.">
              <input sdInput id="requester-name" name="requesterName" [(ngModel)]="requesterName" maxlength="120" />
            </sd-field>
          }
        </div>
      </sd-card>

      <sd-card title="Qué se necesita">
        <div class="space-y-5">
          <sd-field label="Título" for="title" [required]="true" [error]="err('title')" hint="Una frase corta. Ej. Sillas para sala de juntas.">
            <input sdInput id="title" name="title" [(ngModel)]="title" maxlength="160" />
          </sd-field>

          <fieldset>
            <legend class="mb-2 text-sm font-medium text-slate-800">Artículos <span class="text-danger-600" aria-hidden="true">*</span></legend>
            <div class="space-y-3">
              @for (it of items(); track $index; let i = $index) {
                <div class="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1fr_6rem_8rem_8rem_auto] sm:items-end">
                  <sd-field [label]="'Artículo ' + (i + 1)" [for]="'d' + i" [error]="err('items.' + i + '.description')">
                    <input sdInput [id]="'d' + i" [name]="'d' + i" [(ngModel)]="it.description" maxlength="200" placeholder="Qué es" />
                  </sd-field>
                  <sd-field label="Cantidad" [for]="'q' + i" [error]="err('items.' + i + '.quantity')">
                    <input sdInput [id]="'q' + i" [name]="'q' + i" type="number" min="0" max="9999999" [step]="step(it.unit)" [(ngModel)]="it.quantity" (ngModelChange)="touch()" />
                  </sd-field>
                  <sd-field label="Unidad" [for]="'u' + i">
                    <sd-select [inputId]="'u' + i" [name]="'u' + i" [(ngModel)]="it.unit" [options]="unitOptions" />
                  </sd-field>
                  <sd-field label="Precio estimado" [for]="'p' + i">
                    <input sdInput [id]="'p' + i" [name]="'p' + i" type="number" min="0" max="99999999" step="0.01" [(ngModel)]="it.price" (ngModelChange)="touch()" placeholder="Opcional" />
                  </sd-field>
                  <button type="button" (click)="remove(i)" [disabled]="items().length === 1" [attr.aria-label]="'Quitar artículo ' + (i + 1)"
                    class="grid size-10 place-items-center rounded-lg text-slate-400 hover:bg-danger-50 hover:text-danger-600 disabled:opacity-30">
                    <svg lucideTrash2 size="16" aria-hidden="true"></svg>
                  </button>
                </div>
              }
            </div>
            @if (err('items')) { <p class="mt-1.5 text-sm text-danger-600" role="alert">{{ err('items') }}</p> }
            <div class="mt-3 flex items-center justify-between">
              <button sdButton variant="secondary" size="sm" type="button" (click)="add()"><svg lucidePlus size="14" aria-hidden="true"></svg> Agregar artículo</button>
              <p class="text-sm text-slate-600">Total estimado: <span class="tabular font-semibold text-navy-900">{{ total() | money }}</span></p>
            </div>
          </fieldset>
        </div>
      </sd-card>

      <sd-card title="Detalles">
        <div class="grid gap-5 sm:grid-cols-2">
          <sd-field label="Prioridad" for="priority">
            <sd-select inputId="priority" name="priority" [(ngModel)]="priority" [options]="priorityOptions" />
          </sd-field>
          <sd-field label="¿Para cuándo se necesita?" for="needed" [required]="true" [error]="err('needed_by')">
            <sd-date-picker inputId="needed" name="needed" [min]="today" [invalid]="!!err('needed_by')" [(ngModel)]="neededBy" />
          </sd-field>
          <sd-field class="sm:col-span-2" label="¿Para qué se necesita?" for="why" hint="Opcional. Ayuda al administrador a decidir.">
            <textarea sdInput id="why" name="why" rows="2" maxlength="2000" [(ngModel)]="justification"></textarea>
            <sd-char-count [value]="justification" [max]="2000" />
          </sd-field>
        </div>
      </sd-card>

      <div class="flex justify-end gap-3">
        <a sdButton variant="secondary" routerLink="/solicitudes">Cancelar</a>
        <button sdButton type="submit" [loading]="saving()">Enviar a aprobación</button>
      </div>
    </form>
  `,
})
export class NewRequestPage {
  private readonly api = inject(RequestsApi);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthStore);

  protected readonly unitOptions: SelectOption<string>[] = UNITS.map((u) => ({ value: u.value as string, label: u.value }));
  protected readonly priorityOptions: SelectOption<Priority>[] = [
    { value: 'low', label: PRIORITY_LABELS.low, hint: 'Puede esperar' },
    { value: 'normal', label: PRIORITY_LABELS.normal },
    { value: 'high', label: PRIORITY_LABELS.high, hint: 'Pronto' },
    { value: 'urgent', label: PRIORITY_LABELS.urgent, hint: 'Lo antes posible' },
  ];
  protected readonly today = new Date().toISOString().slice(0, 10);
  protected readonly people = rxResource({ stream: () => this.api.people() });
  protected readonly peopleOptions = computed<SelectOption<number>[]>(() => this.others().map((p) => ({ value: p.id, label: p.name, hint: p.department })));
  protected readonly others = computed(() => (this.people.value()?.data ?? []).filter((p) => p.id !== this.auth.user()?.id));

  protected readonly who = signal<'me' | 'user' | 'other'>('user');
  protected requesterId: number | null = null;
  protected requesterName = '';
  protected title = '';
  protected priority: Priority = 'normal';
  protected neededBy = '';
  protected justification = '';
  protected readonly items = signal<ItemDraft[]>([{ description: '', quantity: 1, unit: DEFAULT_UNIT, price: null }]);
  private readonly version = signal(0);
  protected readonly total = computed(() => {
    this.version();
    return this.items().reduce((sum, i) => sum + (i.quantity ?? 0) * (i.price ?? 0), 0);
  });
  protected readonly saving = signal(false);
  protected readonly errors = signal<Record<string, string>>({});

  protected err(f: string) { return this.errors()[f] ?? this.errors()[f + '.0'] ?? null; }
  protected touch() { this.version.update((v) => v + 1); }
  protected step(unit: string) { return quantityStep(unit); }
  protected add() { this.items.update((l) => [...l, { description: '', quantity: 1, unit: DEFAULT_UNIT, price: null }]); }
  protected remove(i: number) { this.items.update((l) => l.filter((_, x) => x !== i)); }

  protected async save() {
    const local: Record<string, string> = {};
    if (!this.title.trim()) local['title'] = 'Escribe un título.';
    if (!this.neededBy) local['needed_by'] = 'Elige la fecha.';
    if (this.who() === 'user' && !this.requesterId) local['requester_id'] = 'Elige a la persona.';
    if (this.who() === 'other' && !this.requesterName.trim()) local['requester_name'] = 'Escribe quién lo pidió.';
    this.items().forEach((it, i) => {
      if (!it.description.trim()) local[`items.${i}.description`] = 'Describe el artículo.';
      if (!it.quantity || it.quantity <= 0) local[`items.${i}.quantity`] = 'La cantidad debe ser mayor a 0.';
      else { const e = unitQuantityError(it.unit, it.quantity, it.description); if (e) local[`items.${i}.quantity`] = e; } // Spec 076.
    });
    this.errors.set(local);
    if (Object.keys(local).length) return;

    this.saving.set(true);
    try {
      const res = await firstValueFrom(this.api.create({
        title: this.title.trim(), justification: this.justification.trim() || null, priority: this.priority, needed_by: this.neededBy,
        items: this.items().map((i) => ({ description: i.description.trim(), quantity: i.quantity!, unit: i.unit, estimated_unit_price: i.price })),
        requester_id: this.who() === 'user' ? this.requesterId : null,
        requester_name: this.who() === 'other' ? this.requesterName.trim() : null,
      }));
      this.toast.success(`${res.data.folio} enviada a aprobación.`);
      await this.router.navigate(['/solicitudes', res.data.id]);
    } catch (e) {
      const err = toApiError(e);
      this.errors.set(err.fields);
      if (!Object.keys(err.fields).length) this.toast.error(err.message);
    } finally {
      this.saving.set(false);
    }
  }
}
