import { ClientStats, Invitation } from './portal.api';

/** Pestañas de Clientes (spec 024 · CA-1). Descubrir y Enviadas son de la spec 028. */
export type ClientTab = 'active' | 'invitations' | 'former' | 'discover' | 'sent';

export const CLIENT_TABS: { value: ClientTab; label: string }[] = [
  { value: 'active', label: 'Activos' },
  { value: 'invitations', label: 'Invitaciones' },
  { value: 'former', label: 'Anteriores' },
  { value: 'discover', label: 'Descubrir' },
  { value: 'sent', label: 'Enviadas' },
];

/** Cada vínculo cae en una sola pestaña: activos, invitaciones pendientes o anteriores (rechazados o quitados). */
export function clientTabOf(status: Invitation['status']): 'active' | 'invitations' | 'former' {
  if (status === 'active') return 'active';
  if (status === 'invited') return 'invitations';
  return 'former';
}

/** Enlaces antiguos de avisos ya guardados usaban `invitaciones`. */
export function normalizeClientTab(value: string | undefined): string | undefined {
  return value === 'invitaciones' ? 'invitations' : value;
}

export function isClientTab(value: string | undefined): value is ClientTab {
  return CLIENT_TABS.some((t) => t.value === value);
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "Cliente desde dic 2026 · 3 solicitudes · 1 ganada · 2 órdenes en curso" (spec 024 · CA-2). */
export function clientSummary(stats: ClientStats | undefined, since: string | null | undefined): string {
  const parts: string[] = [];
  if (since) parts.push(`Cliente desde ${new Date(since).toLocaleDateString('es-MX', { month: 'short', year: 'numeric' }).replace('.', '')}`);
  const s = stats ?? { rfqs_received: 0, quotations_won: 0, orders_open: 0 };
  parts.push(plural(s.rfqs_received, 'solicitud', 'solicitudes'));
  parts.push(plural(s.quotations_won, 'cotización ganada', 'cotizaciones ganadas'));
  parts.push(plural(s.orders_open, 'orden en curso', 'órdenes en curso'));
  return parts.join(' · ');
}
