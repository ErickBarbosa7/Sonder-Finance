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
