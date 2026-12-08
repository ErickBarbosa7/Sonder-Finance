import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ORDER_STATUS_MAP, STATUS_MAP } from './status-badge';
import { SdDatePipe } from '../format/format';

export interface TimelineEntry { status: string; by: string | null; comment: string | null; at: string; }

const DOT: Record<string, string> = {
  success: 'bg-success-600', done: 'bg-success-600', danger: 'bg-danger-600',
  warning: 'bg-warning-500', info: 'bg-primary-600', neutral: 'bg-slate-400',
};

/** Línea de tiempo vertical de estados: quién, cuándo y comentario. */
@Component({
  selector: 'sd-timeline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdDatePipe],
  template: `
    <ol class="relative space-y-6 before:absolute before:inset-y-1 before:left-[7px] before:w-px before:bg-slate-200">
      @for (e of entries(); track $index) {
        <li class="relative pl-7">
          <span [class]="'absolute left-0 top-1 size-[15px] rounded-full ring-4 ring-white ' + dot(e.status)" aria-hidden="true"></span>
          <p class="text-sm font-medium text-navy-900">{{ label(e.status) }}</p>
          <p class="text-xs text-slate-500">{{ e.by ?? 'Sistema' }} · {{ e.at | sdDate: true }}</p>
          @if (e.comment) {
            <p class="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">“{{ e.comment }}”</p>
          }
        </li>
      }
    </ol>
  `,
})
export class SdTimeline {
  readonly entries = input.required<TimelineEntry[]>();
  /** `order` para el historial de una orden de compra (spec 071). */
  readonly kind = input<'order'>();
  private meta(s: string) { return (this.kind() === 'order' ? ORDER_STATUS_MAP[s] : undefined) ?? STATUS_MAP[s]; }
  protected label(s: string) {
    return s === 'pending' ? 'Solicitud enviada' : (this.meta(s)?.label ?? s);
  }
  protected dot(s: string) { return DOT[this.meta(s)?.tone ?? 'neutral']; }
}
