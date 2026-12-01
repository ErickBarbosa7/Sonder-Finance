import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

export interface SegmentOption { value: string; label: string; count?: number; }

/** Filtros tipo píldora con contador (design/design.md). */
@Component({
  selector: 'sd-segmented',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-wrap gap-2', role: 'tablist' },
  template: `
    @for (o of options(); track o.value) {
      <button type="button" role="tab" [attr.aria-selected]="value() === o.value" (click)="value.set(o.value)"
        class="rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 ring-inset transition-colors"
        [class]="value() === o.value ? 'bg-navy-900 text-white ring-navy-900' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'">
        {{ o.label }}@if (o.count !== undefined) {<span class="tabular ml-1 opacity-70">({{ o.count }})</span>}
      </button>
    }
  `,
})
export class SdSegmented {
  readonly options = input.required<SegmentOption[]>();
  readonly value = model.required<string>();
}
