import {
  ChangeDetectionStrategy, Component, ElementRef, computed, forwardRef, inject, input, signal, viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LucideCheck, LucideChevronDown, LucideSearch } from '@lucide/angular';

export interface SelectOption<T = unknown> {
  value: T;
  label: string;
  /** Texto secundario en gris (ej. departamento, ciudad). */
  hint?: string | null;
  disabled?: boolean;
}

let uid = 0;

/**
 * Dropdown propio de Sonder (reemplaza el <select> nativo, que se ve distinto en cada sistema).
 * Funciona con ngModel y formControlName. Teclado: ↑ ↓ Inicio Fin Enter Esc y escribir para buscar.
 */
@Component({
  selector: 'sd-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideChevronDown, LucideCheck, LucideSearch],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SdSelect), multi: true }],
  host: { class: 'relative block', '(document:click)': 'outside($event)' },
  template: `
    <button #trigger type="button" [id]="inputId()" role="combobox" aria-haspopup="listbox" [attr.aria-expanded]="open()"
      [attr.aria-controls]="listId" [attr.aria-invalid]="invalid() || null" [disabled]="disabled()"
      (click)="toggle()" (keydown)="onTriggerKey($event)"
      class="flex min-h-[2.625rem] w-full items-center gap-2 rounded-[var(--radius-control)] bg-white px-3 py-2 text-left text-sm ring-1 ring-inset transition-shadow
        focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 disabled:bg-slate-100 disabled:text-slate-500"
      [class]="open() ? 'ring-2 ring-primary-600' : invalid() ? 'ring-danger-600' : 'ring-slate-300 hover:ring-slate-400'">
      @if (selected(); as s) {
        <span class="min-w-0 flex-1 truncate text-slate-900">{{ s.label }}@if (s.hint) { <span class="text-slate-400"> · {{ s.hint }}</span> }</span>
      } @else {
        <span class="min-w-0 flex-1 truncate text-slate-400">{{ placeholder() }}</span>
      }
      <svg lucideChevronDown size="16" class="shrink-0 text-slate-400 transition-transform" [class.rotate-180]="open()" aria-hidden="true"></svg>
    </button>

    @if (open()) {
      <div class="absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-slate-900/5">
        @if (searchable()) {
          <div class="relative border-b border-slate-100 p-2">
            <svg lucideSearch size="14" class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true"></svg>
            <input #search type="text" [value]="query()" (input)="query.set($any($event.target).value); active.set(0)" (keydown)="onListKey($event)"
              placeholder="Buscar…" aria-label="Buscar opción" [attr.aria-controls]="listId"
              class="h-9 w-full rounded-lg bg-slate-50 pl-8 pr-3 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-600/30" />
          </div>
        }
        <ul [id]="listId" role="listbox" tabindex="-1" class="max-h-64 overflow-y-auto p-1.5" (keydown)="onListKey($event)" #list>
          @for (o of filtered(); track $index; let i = $index) {
            <li role="option" [id]="listId + '-' + i" [attr.aria-selected]="isSelected(o)" [attr.aria-disabled]="o.disabled || null"
              (click)="choose(o)" (mouseenter)="active.set(i)"
              class="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm"
              [class]="o.disabled ? 'cursor-not-allowed text-slate-300' : active() === i ? 'cursor-pointer bg-primary-50 text-primary-800' : 'cursor-pointer text-slate-700'">
              <span class="min-w-0 flex-1">
                <span class="block truncate" [class.font-medium]="isSelected(o)">{{ o.label }}</span>
                @if (o.hint) { <span class="block truncate text-xs text-slate-400">{{ o.hint }}</span> }
              </span>
              @if (isSelected(o)) { <svg lucideCheck size="16" class="shrink-0 text-primary-600" aria-hidden="true"></svg> }
            </li>
          } @empty {
            <li class="px-2.5 py-3 text-center text-sm text-slate-400">{{ empty() }}</li>
          }
        </ul>
      </div>
    }
  `,
})
export class SdSelect<T = unknown> implements ControlValueAccessor {
  readonly options = input.required<SelectOption<T>[]>();
  readonly placeholder = input('Elige una opción');
  readonly inputId = input<string>(`sd-select-${++uid}`);
  readonly invalid = input(false);
  readonly empty = input('Sin opciones');
  /** Muestra buscador cuando hay muchas opciones (por defecto, más de 7). */
  readonly searchable = input<boolean>(false);

  protected readonly listId = `sd-listbox-${uid}`;
  protected readonly open = signal(false);
  protected readonly active = signal(0);
  protected readonly query = signal('');
  protected readonly value = signal<T | null>(null);
  protected readonly disabled = signal(false);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly search = viewChild<ElementRef<HTMLInputElement>>('search');
  private readonly list = viewChild<ElementRef<HTMLUListElement>>('list');

  protected readonly selected = computed(() => this.options().find((o) => o.value === this.value()) ?? null);
  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLocaleLowerCase('es-MX');
    return q ? this.options().filter((o) => `${o.label} ${o.hint ?? ''}`.toLocaleLowerCase('es-MX').includes(q)) : this.options();
  });

  private onChange: (v: T | null) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(v: T | null): void { this.value.set(v ?? null); }
  registerOnChange(fn: (v: T | null) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void { this.disabled.set(d); }

  protected isSelected(o: SelectOption<T>) { return o.value === this.value(); }

  protected toggle() { this.open() ? this.close() : this.show(); }

  private show() {
    this.query.set('');
    const idx = this.options().findIndex((o) => o.value === this.value());
    this.active.set(Math.max(idx, 0));
    this.open.set(true);
    setTimeout(() => {
      (this.search()?.nativeElement ?? this.list()?.nativeElement)?.focus();
      this.scrollActive();
    });
  }

  private close(refocus = true) {
    this.open.set(false);
    this.onTouched();
    if (refocus) this.trigger()?.nativeElement.focus();
  }

  protected choose(o: SelectOption<T>) {
    if (o.disabled) return;
    this.value.set(o.value);
    this.onChange(o.value);
    this.close();
  }

  protected outside(e: MouseEvent) {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.close(false);
  }

  protected onTriggerKey(e: KeyboardEvent) {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      this.show();
    }
  }

  protected onListKey(e: KeyboardEvent) {
    const list = this.filtered();
    const move = (to: number) => {
      e.preventDefault();
      this.active.set(Math.min(Math.max(to, 0), list.length - 1));
      this.scrollActive();
    };
    switch (e.key) {
      case 'ArrowDown': return move(this.active() + 1);
      case 'ArrowUp': return move(this.active() - 1);
      case 'Home': return move(0);
      case 'End': return move(list.length - 1);
      case 'Enter': {
        e.preventDefault();
        const o = list[this.active()];
        if (o) this.choose(o);
        return;
      }
      case 'Escape': e.preventDefault(); return this.close();
      case 'Tab': return this.close(false);
    }
  }

  private scrollActive() {
    this.list()?.nativeElement.querySelector(`#${this.listId}-${this.active()}`)?.scrollIntoView?.({ block: 'nearest' });
  }
}
