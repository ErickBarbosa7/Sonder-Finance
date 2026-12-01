import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { LucideDynamicIcon, LucideIcon } from '@lucide/angular';

@Component({
  selector: 'sd-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block rounded-[var(--radius-card)] border border-slate-200 bg-white' },
  template: `
    @if (title()) {
      <header class="flex items-center justify-between gap-4 px-5 pt-5">
        <div>
          <h2 class="text-base font-semibold text-navy-900">{{ title() }}</h2>
          @if (subtitle()) { <p class="mt-0.5 text-sm text-slate-500">{{ subtitle() }}</p> }
        </div>
        <ng-content select="[cardActions]" />
      </header>
    }
    <div [class]="padded() ? 'p-5' : ''"><ng-content /></div>
  `,
})
export class SdCard {
  readonly title = input<string>();
  readonly subtitle = input<string>();
  readonly padded = input(true);
}

export type StatTone = 'blue' | 'violet' | 'green' | 'amber' | 'rose';
const TONES: Record<StatTone, string> = {
  blue: 'bg-primary-50 text-primary-600',
  violet: 'bg-violet-50 text-violet-600',
  green: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  rose: 'bg-rose-50 text-rose-600',
};

/** KPI con ícono en círculo y tendencia (ver design/design.md). */
@Component({
  selector: 'sd-stat',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideDynamicIcon],
  host: { class: 'flex gap-4 rounded-[var(--radius-card)] border border-slate-200 bg-white p-5' },
  template: `
    @if (icon(); as i) {
      <span [class]="'grid size-10 shrink-0 place-items-center rounded-full ' + toneClass()" aria-hidden="true">
        <svg [lucideIcon]="i" size="20"></svg>
      </span>
    }
    <div class="min-w-0">
      <p class="text-[13px] font-medium text-slate-500">{{ label() }}</p>
      <p class="tabular mt-1 text-2xl font-semibold tracking-tight text-navy-900">{{ value() }}</p>
      @if (trend() !== undefined) {
        <p class="mt-1 text-xs text-slate-500">
          <span [class]="trendUp() ? 'font-medium text-success-600' : 'font-medium text-danger-600'">
            {{ trendUp() ? '↑' : '↓' }} {{ trendAbs() }}%
          </span>
          {{ trendLabel() }}
        </p>
      }
    </div>
  `,
})
export class SdStat {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly icon = input<LucideIcon>();
  readonly tone = input<StatTone>('blue');
  readonly trend = input<number>();
  readonly trendLabel = input('vs mes anterior');
  protected readonly toneClass = computed(() => TONES[this.tone()]);
  protected readonly trendUp = computed(() => (this.trend() ?? 0) >= 0);
  protected readonly trendAbs = computed(() => Math.abs(this.trend() ?? 0));
}
