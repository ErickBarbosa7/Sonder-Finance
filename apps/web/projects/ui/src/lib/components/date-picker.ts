import {
  ChangeDetectionStrategy, Component, ElementRef, computed, forwardRef, inject, input, signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LucideCalendar, LucideChevronLeft, LucideChevronRight } from '@lucide/angular';
import { formatDate } from '../format/format';
import { YMD, addDays, addMonths, clampKey, fromKey, isOutOfRange, monthGrid, toKey, todayKey } from './date-utils';

let uid = 0;
const LOCALE = 'es-MX';
const monthFmt = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' });
const weekdayLong = new Intl.DateTimeFormat(LOCALE, { weekday: 'long' });
const weekdayNarrow = new Intl.DateTimeFormat(LOCALE, { weekday: 'narrow' });
const dayLabel = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

interface Cell { key: string; day: number; inMonth: boolean; today: boolean; selected: boolean; disabled: boolean; label: string }

/**
 * Selector de fecha propio de Sonder (reemplaza <input type="date">, cuyo calendario no se puede estilizar). Spec 049.
 * Valor: 'YYYY-MM-DD' o vacío. Funciona con ngModel y formControlName.
 * Teclado: ← → ↑ ↓ mueven el día, Inicio/Fin la semana, RePág/AvPág el mes, Enter elige, Esc cierra.
 */
@Component({
  selector: 'sd-date-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideCalendar, LucideChevronLeft, LucideChevronRight],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SdDatePicker), multi: true }],
  host: { class: 'relative block', '(document:click)': 'outside($event)' },
  template: `
    <button #trigger type="button" [id]="inputId()" aria-haspopup="dialog" [attr.aria-expanded]="open()"
      [attr.aria-controls]="panelId" [attr.aria-invalid]="invalid() || null" [disabled]="disabled()" (click)="toggle()"
      class="flex min-h-[2.625rem] w-full items-center gap-2 rounded-[var(--radius-control)] bg-white px-3 py-2 text-left text-sm ring-1 ring-inset transition-shadow
        focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 disabled:bg-slate-100 disabled:text-slate-500"
      [class]="open() ? 'ring-2 ring-primary-600' : invalid() ? 'ring-danger-600' : 'ring-slate-300 hover:ring-slate-400'">
      <span class="min-w-0 flex-1 truncate" [class]="value() ? 'text-slate-900' : 'text-slate-400'">{{ display() }}</span>
      <svg lucideCalendar size="16" class="shrink-0 text-slate-400" aria-hidden="true"></svg>
    </button>

    @if (open()) {
      <div [id]="panelId" role="dialog" aria-label="Elegir fecha" (keydown)="onKey($event)"
        class="absolute z-40 mt-1.5 w-[18.5rem] max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3 shadow-lg ring-1 ring-slate-900/5"
        [class]="align() === 'end' ? 'right-0' : 'left-0'">
        <div class="mb-2 flex items-center justify-between">
          <button type="button" class="grid size-8 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-primary-600" aria-label="Mes anterior" (click)="shiftMonth(-1)">
            <svg lucideChevronLeft size="16" aria-hidden="true"></svg>
          </button>
          <p class="text-sm font-semibold capitalize text-navy-900" aria-live="polite">{{ monthLabel() }}</p>
          <button type="button" class="grid size-8 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-primary-600" aria-label="Mes siguiente" (click)="shiftMonth(1)">
            <svg lucideChevronRight size="16" aria-hidden="true"></svg>
          </button>
        </div>
        <div class="grid grid-cols-7 text-center" role="grid" [attr.aria-label]="monthLabel()">
          @for (w of weekdays; track w.long) {
            <span class="py-1 text-xs font-medium uppercase text-slate-400" role="columnheader" [attr.aria-label]="w.long">{{ w.narrow }}</span>
          }
          @for (c of cells(); track c.key) {
            <button type="button" role="gridcell" [attr.data-date]="c.key" [disabled]="c.disabled" [attr.aria-selected]="c.selected"
              [attr.aria-current]="c.today ? 'date' : null" [attr.aria-label]="c.label" [tabindex]="c.key === active() ? 0 : -1"
              (click)="choose(c.key)"
              class="tabular mx-auto grid size-9 place-items-center rounded-full text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-600"
              [class]="cellClass(c)">{{ c.day }}</button>
          }
        </div>
        <div class="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
          <button type="button" class="rounded-lg px-2.5 py-1.5 text-sm font-medium text-primary-700 hover:bg-primary-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
            [disabled]="todayDisabled()" (click)="choose(today)">Hoy</button>
          @if (clearable() && value()) {
            <button type="button" class="rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100" (click)="clear()">Borrar</button>
          }
        </div>
      </div>
    }
  `,
})
export class SdDatePicker implements ControlValueAccessor {
  /** Fecha mínima y máxima permitidas ('YYYY-MM-DD'). */
  readonly min = input<string | null>(null);
  readonly max = input<string | null>(null);
  readonly placeholder = input('Elige una fecha');
  readonly inputId = input<string>(`sd-date-${++uid}`);
  readonly invalid = input(false);
  readonly clearable = input(true);
  /** Alineación del calendario respecto al campo; 'end' evita que se corte en el borde derecho. */
  readonly align = input<'start' | 'end'>('start');

  protected readonly panelId = `sd-date-panel-${uid}`;
  protected readonly today = todayKey();
  protected readonly weekdays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(2024, 0, 1 + i); // 1 ene 2024 es lunes
    return { long: weekdayLong.format(d), narrow: weekdayNarrow.format(d) };
  });
  protected readonly open = signal(false);
  protected readonly value = signal<string>('');
  protected readonly active = signal<string>(this.today);
  protected readonly disabled = signal(false);
  private readonly host = inject(ElementRef<HTMLElement>);

  private readonly view = computed<YMD>(() => fromKey(this.active()) ?? fromKey(this.today)!);
  protected readonly monthLabel = computed(() => monthFmt.format(new Date(this.view().y, this.view().m, 1)));
  protected readonly display = computed(() => (this.value() ? formatDate(this.value()) : this.placeholder()));
  protected readonly todayDisabled = computed(() => isOutOfRange(this.today, this.min(), this.max()));
  protected readonly cells = computed<Cell[]>(() => {
    const v = this.view();
    return monthGrid(v).map((d) => {
      const key = toKey(d);
      return {
        key, day: d.d, inMonth: d.m === v.m, today: key === this.today, selected: key === this.value(),
        disabled: isOutOfRange(key, this.min(), this.max()), label: dayLabel.format(new Date(d.y, d.m, d.d)),
      };
    });
  });

  private onChange: (v: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(v: string | null): void { this.value.set(fromKey(v) ? v! : ''); }
  registerOnChange(fn: (v: string | null) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void { this.disabled.set(d); }

  protected cellClass(c: Cell): string {
    if (c.disabled) return 'cursor-not-allowed text-slate-300';
    if (c.selected) return 'bg-primary-600 font-semibold text-white';
    const base = c.today ? 'font-semibold text-primary-700 ring-1 ring-inset ring-primary-300 ' : '';
    return base + (c.inMonth ? 'text-slate-700 hover:bg-primary-50' : 'text-slate-400 hover:bg-slate-100');
  }

  protected toggle() { this.open() ? this.close() : this.show(); }

  private show() {
    const start = this.value() || clampKey(this.today, this.min(), this.max());
    this.active.set(start);
    this.open.set(true);
    this.focusActive();
  }

  private close(refocus = true) {
    this.open.set(false);
    this.onTouched();
    if (refocus) (this.host.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[aria-haspopup]')?.focus();
  }

  protected choose(key: string) {
    if (isOutOfRange(key, this.min(), this.max())) return;
    this.value.set(key);
    this.onChange(key);
    this.close();
  }

  protected clear() {
    this.value.set('');
    this.onChange(null);
    this.close();
  }

  protected shiftMonth(by: number) { this.active.set(toKey(addMonths(this.view(), by))); }

  protected outside(e: MouseEvent) {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.close(false);
  }

  protected onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return this.close(); }
    if (e.key === 'Tab') return this.close(false);
    if (!(e.target as HTMLElement).dataset['date']) return;
    const v = this.view();
    const moves: Record<string, YMD> = {
      ArrowLeft: addDays(v, -1), ArrowRight: addDays(v, 1), ArrowUp: addDays(v, -7), ArrowDown: addDays(v, 7),
      PageUp: addMonths(v, -1), PageDown: addMonths(v, 1),
      Home: addDays(v, -((new Date(v.y, v.m, v.d).getDay() + 6) % 7)),
      End: addDays(v, 6 - ((new Date(v.y, v.m, v.d).getDay() + 6) % 7)),
    };
    const next = moves[e.key];
    if (next) { e.preventDefault(); this.active.set(toKey(next)); this.focusActive(); }
  }

  private focusActive() {
    setTimeout(() => (this.host.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(`[data-date="${this.active()}"]`)?.focus());
  }
}
