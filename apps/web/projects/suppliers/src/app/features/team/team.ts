/** Persona del equipo del proveedor (spec 023). */
export interface TeamMember {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  is_active: boolean;
  /** Aún no creó su contraseña. */
  pending: boolean;
  is_me: boolean;
}

export type MemberState = 'active' | 'pending' | 'inactive';

export function memberState(m: Pick<TeamMember, 'is_active' | 'pending'>): MemberState {
  if (!m.is_active) return 'inactive';
  return m.pending ? 'pending' : 'active';
}

export const STATE_LABEL: Record<MemberState, { label: string; cls: string }> = {
  active: { label: 'Activa', cls: 'bg-success-50 text-success-800 ring-success-600/30' },
  pending: { label: 'Invitación pendiente', cls: 'bg-warning-50 text-warning-800 ring-warning-500/40' },
  inactive: { label: 'Desactivada', cls: 'bg-slate-100 text-slate-600 ring-slate-300' },
};

/** Qué se puede hacer con cada persona. La cuenta siempre conserva al menos una activa (CA-3). */
export function memberActions(m: TeamMember, team: TeamMember[]): { canDeactivate: boolean; canActivate: boolean; canResend: boolean; why?: string } {
  const activeCount = team.filter((x) => x.is_active).length;
  const lastActive = m.is_active && activeCount <= 1;
  return {
    canDeactivate: m.is_active && !lastActive,
    canActivate: !m.is_active,
    canResend: m.is_active && m.pending && !m.is_me,
    why: lastActive ? 'La cuenta necesita al menos una persona activa.' : undefined,
  };
}

export function initials(name: string): string {
  return name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('');
}
