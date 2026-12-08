import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type Tone = 'neutral' | 'warning' | 'info' | 'success' | 'done' | 'danger';

/** Estado del dominio → texto en español + tono. Fuente: docs/04-ux-ui.md */
export const STATUS_MAP: Record<string, { label: string; tone: Tone }> = {
  draft: { label: 'Borrador', tone: 'neutral' },
  pending: { label: 'Pendiente', tone: 'warning' },
  changes_requested: { label: 'Cambios solicitados', tone: 'warning' },
  approved: { label: 'Aprobada', tone: 'success' },
  rejected: { label: 'Rechazada', tone: 'danger' },
  cancelled: { label: 'Cancelada', tone: 'danger' },
  in_sourcing: { label: 'En cotización', tone: 'info' },
  ordered: { label: 'Ordenada', tone: 'info' },
  completed: { label: 'Completada', tone: 'done' },
  open: { label: 'Abierta', tone: 'info' },
  closed: { label: 'Cerrada', tone: 'done' },
  awarded: { label: 'Adjudicada', tone: 'success' },
  invited: { label: 'Invitado', tone: 'warning' },
  viewed: { label: 'Vista', tone: 'info' },
  quoted: { label: 'Cotizó', tone: 'success' },
  declined: { label: 'Declinó', tone: 'neutral' },
  submitted: { label: 'Enviada', tone: 'info' },
  selected: { label: 'Seleccionada', tone: 'success' },
  discarded: { label: 'Descartada', tone: 'neutral' },
  expired: { label: 'Vencida', tone: 'danger' },
  issued: { label: 'Emitida', tone: 'info' },
  accepted: { label: 'Aceptada', tone: 'success' },
  in_progress: { label: 'En proceso', tone: 'info' },
  delivered: { label: 'Entregada', tone: 'done' },
  active: { label: 'Activo', tone: 'success' },
  withdrawn: { label: 'No pudo surtir', tone: 'danger' },
};

/** Spec 071: en órdenes, `declined` es el proveedor que no puede surtir (no una invitación declinada). */
export const ORDER_STATUS_MAP: Record<string, { label: string; tone: Tone }> = {
  declined: { label: 'Rechazada por el proveedor', tone: 'danger' },
};

const TONES: Record<Tone, string> = {
  neutral: 'bg-slate-100 text-slate-700 ring-slate-300',
  warning: 'bg-warning-50 text-warning-800 ring-warning-500/40',
  info: 'bg-primary-50 text-primary-700 ring-primary-500/30',
  success: 'bg-success-50 text-success-800 ring-success-600/30',
  done: 'bg-success-600 text-white ring-success-600',
  danger: 'bg-danger-50 text-danger-800 ring-danger-600/30',
};

@Component({
  selector: 'sd-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'classes()' },
  template: `<span class="size-1.5 rounded-full bg-current" aria-hidden="true"></span>{{ meta().label }}`,
})
export class SdStatusBadge {
  readonly status = input.required<string>();
  /** `order` para estados de órdenes de compra. */
  readonly kind = input<'order'>();
  protected readonly meta = computed(() =>
    (this.kind() === 'order' ? ORDER_STATUS_MAP[this.status()] : undefined) ?? STATUS_MAP[this.status()] ?? { label: this.status(), tone: 'neutral' as Tone });
  protected readonly classes = computed(
    () => 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ' + TONES[this.meta().tone],
  );
}
