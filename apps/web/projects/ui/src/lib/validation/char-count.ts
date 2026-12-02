import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Contador `n/máx` para campos largos (spec 031 · CA-2). */
@Component({
  selector: 'sd-char-count',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'mt-1 block text-right text-xs', '[class.text-danger-600]': 'near()', '[class.text-slate-500]': '!near()', 'aria-live': 'polite' },
  template: `{{ length() }}/{{ max() }}`,
})
export class SdCharCount {
  readonly value = input<string | null | undefined>('');
  readonly max = input.required<number>();
  protected readonly length = computed(() => (this.value() ?? '').length);
  protected readonly near = computed(() => this.length() >= this.max() * 0.9);
}
