import { ChangeDetectionStrategy, Component, Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideX } from '@lucide/angular';

/** Cuánto dura cada aviso en pantalla (ms). */
export const TOAST_MS = { success: 4000, info: 4000, error: 8000, action: 10000 } as const;

export type ToastKind = 'success' | 'error' | 'info';
/** Spec 073: botón dentro del aviso que lleva al siguiente paso. */
export interface ToastAction { label: string; link: (string | number)[]; queryParams?: Record<string, string | number>; }
export interface Toast { id: number; kind: ToastKind; message: string; action?: ToastAction; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private nextId = 0;

  /** Todos desaparecen solos; los errores duran más para dar tiempo de leerlos. Se pueden cerrar antes con la ✕. */
  success(message: string, action?: ToastAction) { this.push('success', message, action ? TOAST_MS.action : TOAST_MS.success, action); }
  info(message: string) { this.push('info', message, TOAST_MS.info); }
  error(message: string) { this.push('error', message, TOAST_MS.error); }

  dismiss(id: number) { this.toasts.update((list) => list.filter((t) => t.id !== id)); }

  private push(kind: ToastKind, message: string, timeout?: number, action?: ToastAction) {
    const id = ++this.nextId;
    this.toasts.update((list) => [...list, { id, kind, message, ...(action ? { action } : {}) }]);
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
        <div class="flex-1">
          <p class="text-slate-800">{{ t.message }}</p>
          @if (t.action; as a) {
            <button type="button" class="mt-2 rounded-md bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40" (click)="go(t.id, a)">{{ a.label }}</button>
          }
        </div>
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
  private readonly router = inject(Router);

  protected go(id: number, a: ToastAction) {
    this.service.dismiss(id);
    void this.router.navigate(a.link, { queryParams: a.queryParams });
  }
}
