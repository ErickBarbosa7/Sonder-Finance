import { DirectoryCompany, SentRequest } from './portal.api';

/** Qué ve y qué puede hacer el proveedor ante una empresa del directorio (028 · CA-2, CA-7). */
const RETRY_DATE = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', timeZone: 'UTC' });

export function companyAction(c: Pick<DirectoryCompany, 'link_status' | 'retry_at'>): { label: string; canRequest: boolean; hint?: string } {
  // Spec 075: tras un rechazo o una baja, espera 30 días (028 · CA-6) y lo dice antes de intentar.
  if (c.retry_at) {
    return { label: `Podrás pedirlo el ${RETRY_DATE.format(new Date(`${c.retry_at}T00:00:00Z`))}`, canRequest: false, hint: 'Tras un rechazo o una baja hay que esperar 30 días para volver a pedir conexión.' };
  }
  switch (c.link_status) {
    case 'active': return { label: 'Ya trabajas con ella', canRequest: false };
    case 'requested': return { label: 'Solicitud enviada', canRequest: false };
    case 'invited': return { label: 'Te invitó', canRequest: false, hint: 'Responde su invitación en la pestaña Invitaciones.' };
    default: return { label: 'Pedir conexión', canRequest: true };
  }
}

const SENT_LABEL: Record<SentRequest['status'], { label: string; cls: string }> = {
  pending: { label: 'Pendiente', cls: 'bg-warning-50 text-warning-800 ring-warning-500/40' },
  accepted: { label: 'Aceptada', cls: 'bg-success-50 text-success-800 ring-success-600/30' },
  rejected: { label: 'No aceptada', cls: 'bg-slate-100 text-slate-600 ring-slate-300' },
};

export function sentLabel(status: SentRequest['status']) { return SENT_LABEL[status]; }

export const MESSAGE_LIMIT = 300;
