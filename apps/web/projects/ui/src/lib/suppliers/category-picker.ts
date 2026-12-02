import { ChangeDetectionStrategy, Component, computed, input, model, signal } from '@angular/core';
import { LucidePlus, LucideX } from '@lucide/angular';
import { addCustomCategory, customCategories } from './category-input';
import { Category } from './suppliers.models';

/**
 * Selección múltiple de categorías como chips accesibles. Con `allowCustom` (spec 030) también
 * se puede escribir una categoría propia, que cuenta dentro de `max`.
 */
@Component({
  selector: 'sd-category-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucidePlus, LucideX],
  host: { role: 'group' },
  template: `
    <div class="flex flex-wrap gap-2">
      @for (c of options(); track c.value) {
        @let on = value().includes(c.value);
        <button type="button" [attr.aria-pressed]="on" (click)="toggle(c.value)"
          class="rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset transition-colors"
          [class]="on ? 'bg-primary-600 text-white ring-primary-600' : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50'">
          {{ c.label }}
        </button>
      }
      @for (c of own(); track c) {
        <button type="button" aria-pressed="true" [attr.aria-label]="'Quitar ' + c" (click)="toggle(c)"
          class="inline-flex items-center gap-1.5 rounded-full bg-primary-600 px-3 py-1.5 text-sm font-medium text-white ring-1 ring-inset ring-primary-600">
          {{ c }} <svg lucideX size="14" aria-hidden="true"></svg>
        </button>
      }
      @if (allowCustom() && !adding()) {
        <button type="button" (click)="adding.set(true)"
          class="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-primary-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
          <svg lucidePlus size="14" aria-hidden="true"></svg> Otra categoría
        </button>
      }
    </div>

    @if (allowCustom() && adding()) {
      <div class="mt-3 flex flex-wrap items-start gap-2">
        <div>
          <label class="sr-only" for="custom-category">Otra categoría</label>
          <input id="custom-category" type="text" maxlength="40" [value]="draft()" (input)="draft.set($any($event.target).value); error.set(null)"
            (keydown.enter)="$event.preventDefault(); add()" placeholder="Ej. Uniformes"
            class="h-9 w-56 rounded-lg border-0 bg-white px-3 text-sm ring-1 ring-inset ring-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-600"
            [attr.aria-invalid]="error() ? 'true' : null" [attr.aria-describedby]="error() ? 'custom-category-error' : null" />
          @if (error()) { <p id="custom-category-error" class="mt-1 text-xs text-danger-600" role="alert">{{ error() }}</p> }
        </div>
        <button type="button" (click)="add()" class="h-9 rounded-lg bg-primary-600 px-3 text-sm font-semibold text-white hover:bg-primary-700">Agregar</button>
        <button type="button" (click)="cancel()" class="h-9 rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-slate-100">Cancelar</button>
      </div>
    }
  `,
})
export class SdCategoryPicker {
  readonly options = input.required<Category[]>();
  readonly value = model<string[]>([]);
  /** Spec 030: permite escribir categorías que no están en la lista. */
  readonly allowCustom = input(false);
  /** Tope de categorías (las propias cuentan). */
  readonly max = input<number>();

  protected readonly own = computed(() => customCategories(this.value(), this.options()));
  protected readonly adding = signal(false);
  protected readonly draft = signal('');
  protected readonly error = signal<string | null>(null);

  protected toggle(v: string) {
    this.value.update((list) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]));
  }

  protected add() {
    const res = addCustomCategory(this.value(), this.draft(), this.options(), this.max());
    if (res.error) { this.error.set(res.error); return; }
    this.value.set(res.value);
    this.draft.set('');
    this.error.set(null);
  }

  protected cancel() {
    this.adding.set(false);
    this.draft.set('');
    this.error.set(null);
  }
}
