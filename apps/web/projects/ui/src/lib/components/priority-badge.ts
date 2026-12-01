import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LucideZap, LucideArrowDown, LucideMinus, LucideArrowUp } from '@lucide/angular';

export type Priority = 'low' | 'normal' | 'high' | 'urgent';

export const PRIORITY_LABELS: Record<Priority, string> = { low: 'Baja', normal: 'Normal', high: 'Alta', urgent: 'Urgente' };

@Component({
  selector: 'sd-priority-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideZap, LucideArrowDown, LucideMinus, LucideArrowUp],
  host: { '[class]': 'classes()' },
  template: `
    @switch (priority()) {
      @case ('urgent') { <svg lucideZap size="12" aria-hidden="true"></svg> }
      @case ('high') { <svg lucideArrowUp size="12" aria-hidden="true"></svg> }
      @case ('low') { <svg lucideArrowDown size="12" aria-hidden="true"></svg> }
      @default { <svg lucideMinus size="12" aria-hidden="true"></svg> }
    }
    {{ label() }}
  `,
})
export class SdPriorityBadge {
  readonly priority = input.required<Priority>();
  protected readonly label = computed(() => `Prioridad ${PRIORITY_LABELS[this.priority()].toLowerCase()}`);
  protected readonly classes = computed(() => {
    const tone = {
      urgent: 'bg-rose-50 text-rose-700 ring-rose-200',
      high: 'bg-orange-50 text-orange-700 ring-orange-200',
      normal: 'bg-slate-50 text-slate-600 ring-slate-200',
      low: 'bg-slate-50 text-slate-500 ring-slate-200',
    }[this.priority()];
    return 'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ' + tone;
  });
}
