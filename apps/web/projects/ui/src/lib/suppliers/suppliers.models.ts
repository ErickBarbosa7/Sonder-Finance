export interface Category { value: string; label: string; }

export type LinkStatus = 'invited' | 'requested' | 'active' | 'rejected' | 'removed';

export interface SupplierProfile {
  id: number;
  name: string;
  legal_name: string;
  city: string | null;
  categories: Category[];
  description: string | null;
  rfc?: string;
  email?: string;
  phone?: string;
  address?: string | null;
  /** Spec 010: alta hecha por una empresa y el contacto aún no crea su contraseña. */
  pending_activation?: boolean;
  contact_name?: string | null;
  has_portal?: boolean;
  onboarded_by_us?: boolean;
  link: { status: LinkStatus; invited_at: string | null; responded_at: string | null; removed_at?: string | null } | null;
}

/** RFC mexicano: 3-4 letras + fecha AAMMDD + homoclave. */
export const RFC_PATTERN = /^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/i;
