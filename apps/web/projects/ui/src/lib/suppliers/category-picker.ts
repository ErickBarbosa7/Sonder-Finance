import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { Category } from './suppliers.models';

/** Selección múltiple de categorías como chips accesibles. */
@Component({
  selector: 'sd-category-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-wrap gap-2', role: 'group' },
  template: `
    @for (c of options(); track c.value) {
      @let on = value().includes(c.value);
      <button type="button" [attr.aria-pressed]="on" (click)="toggle(c.value)"
        class="rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset transition-colors"
        [class]="on ? 'bg-primary-600 text-white ring-primary-600' : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50'">
        {{ c.label }}
      </button>
    }
  `,
})
export class SdCategoryPicker {
  readonly options = input.required<Category[]>();
  readonly value = model<string[]>([]);

  protected toggle(v: string) {
    this.value.update((list) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]));
  }
}
