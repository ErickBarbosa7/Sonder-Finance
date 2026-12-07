import type { TextSize, ThemePref } from '../settings/preferences';
export type ClientApp = 'business' | 'suppliers' | 'mobile';
export type CompanyRole = 'admin' | 'buyer' | 'requester';

export interface CompanyMembership {
  id: number;
  name: string;
  department: { id: number; name: string } | null;
  roles: CompanyRole[];
}

export interface Me {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  must_change_password?: boolean;
  /** Spec 051: tema y tamaño de texto de la cuenta; null si nunca los guardó. */
  preferences?: { theme: ThemePref; text_size: TextSize } | null;
  type: 'company' | 'supplier';
  supplier: { id: number; name: string } | null;
  companies: CompanyMembership[];
}

export interface LoginResponse { token: string; user: Me; }

export const ROLE_LABELS: Record<CompanyRole, string> = {
  admin: 'Administrador',
  buyer: 'Comprador',
  requester: 'Solicitante',
};

/** Spec 038: quien solo pide (requester) usa la app móvil, no Business. */
export function isRequesterOnly(roles: readonly CompanyRole[]): boolean {
  return roles.length > 0 && roles.every((r) => r === 'requester');
}
