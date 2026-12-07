import { ChangeDetectionStrategy, Component, Injectable, inject, signal } from '@angular/core';
import { LucideX } from '@lucide/angular';

/** Cuánto dura cada aviso en pantalla (ms). */
export const TOAST_MS = { success: 4000, info: 4000, error: 8000 } as const;

export type ToastKind = 'success' | 'error' | 'info';
export interface Toast { id: number; kind: ToastKind; message: string; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private nextId = 0;

  /** Todos desaparecen solos; los errores duran más para dar tiempo de leerlos. Se pueden cerrar antes con la ✕. */
  success(message: string) { this.push('success', message, TOAST_MS.success); }
  info(message: string) { this.push('info', message, TOAST_MS.info); }
  error(message: string) { this.push('error', message, TOAST_MS.error); }

  dismiss(id: number) { this.toasts.update((list) => list.filter((t) => t.id !== id)); }

  private push(kind: ToastKind, message: string, timeout?: number) {
    const id = ++this.nextId;
    this.toasts.update((list) => [...list, { id, kind, message }]);
    if (timeout) setTimeout(() => this.dismiss(id), timeout);
  }
}

const KIND: Record<ToastKind, string> = {
  success: 'border-l-success-600',
  error: 'border-l-danger-600',
  info: 'border-l-primary-600',
};

@Component({
  selector: 'sd-toaster',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideX],
  host: { class: 'pointer-events-none fixed right-4 top-4 z-50 flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2', 'aria-live': 'polite' },
  template: `
    @for (t of service.toasts(); track t.id) {
      <div [class]="'pointer-events-auto flex items-start gap-3 rounded-lg border-l-4 bg-white p-4 text-sm shadow-lg ring-1 ring-slate-200 ' + kind[t.kind]"
        [attr.role]="t.kind === 'error' ? 'alert' : 'status'">
        <p class="flex-1 text-slate-800">{{ t.message }}</p>
        <button type="button" class="-m-1 grid size-7 shrink-0 place-items-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40" (click)="service.dismiss(t.id)" aria-label="Cerrar notificación">
          <svg lucideX size="16" aria-hidden="true"></svg>
        </button>
      </div>
    }
  `,
})
export class SdToaster {
  protected readonly service = inject(ToastService);
  protected readonly kind = KIND;
}
