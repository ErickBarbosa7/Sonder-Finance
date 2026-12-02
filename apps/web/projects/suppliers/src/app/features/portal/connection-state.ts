import { DirectoryCompany, SentRequest } from './portal.api';

/** Qué ve y qué puede hacer el proveedor ante una empresa del directorio (028 · CA-2, CA-7). */
export function companyAction(c: Pick<DirectoryCompany, 'link_status'>): { label: string; canRequest: boolean; hint?: string } {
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
