import { ChangeDetectionStrategy, Component, Injectable, inject, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';
export interface Toast { id: number; kind: ToastKind; message: string; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private nextId = 0;

  success(message: string) { this.push('success', message, 4000); }
  info(message: string) { this.push('info', message, 4000); }
  /** Los errores persisten hasta que el usuario los cierra. */
  error(message: string) { this.push('error', message); }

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
  host: { class: 'fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-2', 'aria-live': 'polite' },
  template: `
    @for (t of service.toasts(); track t.id) {
      <div [class]="'flex items-start gap-3 rounded-lg border-l-4 bg-white p-4 text-sm shadow-lg ring-1 ring-slate-200 ' + kind[t.kind]"
        [attr.role]="t.kind === 'error' ? 'alert' : 'status'">
        <p class="flex-1 text-slate-800">{{ t.message }}</p>
        <button type="button" class="text-slate-400 hover:text-slate-700" (click)="service.dismiss(t.id)" aria-label="Cerrar notificación">✕</button>
      </div>
    }
  `,
})
export class SdToaster {
  protected readonly service = inject(ToastService);
  protected readonly kind = KIND;
}
