import { LucideCircleDot, LucideFileCheck, LucideIcon, LucideInbox, LucidePackage } from '@lucide/angular';
import { AttentionItem, SupplierDashboard } from '../portal/portal.api';

export interface AttentionView { label: string; action: string; icon: LucideIcon; urgent: boolean }

/** Cómo se presenta cada tipo de pendiente (020 · CA-2). `urgent` = cierra en menos de 48 h. */
export function attentionView(item: AttentionItem, now: Date = new Date()): AttentionView {
  const urgent = item.due_at !== null && new Date(item.due_at).getTime() - now.getTime() <= 48 * 3_600_000;
  switch (item.kind) {
    case 'invitation': return { label: 'Invitación', action: 'Responder', icon: LucideInbox, urgent: false };
    case 'quote': return { label: 'Por cotizar', action: 'Cotizar', icon: LucideCircleDot, urgent };
    case 'review': return { label: 'Revisa tu cotización', action: 'Revisar', icon: LucideFileCheck, urgent };
    case 'order': return { label: 'Orden nueva', action: 'Aceptar', icon: LucidePackage, urgent: false };
  }
}

/** "Sin datos" cuando no hay cotizaciones resueltas en 90 días (020 · CA-1). */
export function winRateText(stats: SupplierDashboard['stats']): string {
  return stats.win_rate === null ? 'Sin datos' : `${stats.win_rate}%`;
}

export function setupCount(setup: SupplierDashboard['setup']): number {
  return Object.values(setup).filter(Boolean).length;
}
