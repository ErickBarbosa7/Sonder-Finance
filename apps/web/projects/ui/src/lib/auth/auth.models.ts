export type ClientApp = 'business' | 'suppliers' | 'mobile';
export type CompanyRole = 'owner' | 'admin' | 'buyer' | 'approver' | 'requester';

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
  type: 'company' | 'supplier';
  supplier: { id: number; name: string } | null;
  companies: CompanyMembership[];
}

export interface LoginResponse { token: string; user: Me; }

export const ROLE_LABELS: Record<CompanyRole, string> = {
  owner: 'Propietario',
  admin: 'Administrador',
  buyer: 'Comprador',
  approver: 'Aprobador',
  requester: 'Solicitante',
};
