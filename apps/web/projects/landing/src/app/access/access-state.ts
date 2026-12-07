import { LoginResponse, isRequesterOnly } from 'ui';
/** Reglas y textos del modal de acceso único (spec 029). Sin Angular: se prueban solas. */
export type AccountType = 'business' | 'suppliers';
export type AccessView = 'entrar' | 'crear' | 'recuperar' | 'restablecer';

/** Spec 051 · CA-8. */
export const SESSION_EXPIRED_MESSAGE = 'Tu sesión venció. Entra de nuevo.';

export interface AccessRequest {
  view: AccessView;
  type: AccountType;
  /** Ruta interna a la que volver después de entrar (RN-2). */
  volver?: string;
  /** Spec 051 · CA-8: la app mandó aquí porque la sesión venció. */
  expirada?: boolean;
  /** Restablecer contraseña: datos del enlace del correo. */
  token?: string;
  email?: string;
  invite?: boolean;
}

export const TYPE_OPTIONS: { value: AccountType; title: string; hint: string }[] = [
  { value: 'business', title: 'Soy una empresa y quiero comprar', hint: 'Pides cotizaciones y comparas proveedores.' },
  { value: 'suppliers', title: 'Soy un proveedor y quiero vender', hint: 'Recibes solicitudes y envías cotizaciones.' },
];

const ROUTE_VIEWS: Record<string, AccessView> = {
  'iniciar-sesion': 'entrar',
  'crear-cuenta': 'crear',
  recuperar: 'recuperar',
  restablecer: 'restablecer',
};

/** Acepta los nombres que ya viajan en enlaces y correos. */
export function normalizeType(value?: string | null): AccountType {
  return value === 'suppliers' || value === 'proveedores' ? 'suppliers' : 'business';
}

/** Título y frase de cada paso: dicen qué va a pasar (CA-7). */
export function viewCopy(view: AccessView, type: AccountType, invite = false): { title: string; subtitle: string } {
  switch (view) {
    case 'entrar':
      return { title: 'Entra a tu cuenta', subtitle: 'Sirve para empresas y proveedores. Usa el correo con el que te registraste.' };
    case 'crear':
      return type === 'suppliers'
        ? { title: 'Crea tu cuenta de proveedor', subtitle: 'Es gratis. Las empresas te encuentran y te piden cotizaciones.' }
        : { title: 'Crea la cuenta de tu empresa', subtitle: 'En unos minutos puedes pedir cotizaciones y comparar proveedores.' };
    case 'recuperar':
      return { title: 'Recupera tu acceso', subtitle: 'Te enviaremos un enlace por correo para elegir una contraseña nueva.' };
    case 'restablecer':
      return invite
        ? { title: 'Crea tu contraseña', subtitle: 'Con ella entrarás a tu cuenta.' }
        : { title: 'Elige una contraseña nueva', subtitle: 'Úsala para volver a entrar.' };
  }
}

/** Enlaces de pie de cada paso. */
export function footerLinks(view: AccessView, type: AccountType): { label: string; view: AccessView }[] {
  switch (view) {
    case 'entrar':
      return [
        { label: '¿Olvidaste tu contraseña?', view: 'recuperar' },
        { label: type === 'suppliers' ? '¿Aún no tienes cuenta? Crea tu cuenta de proveedor' : '¿Aún no tienes cuenta? Crea la cuenta de tu empresa', view: 'crear' },
      ];
    case 'crear':
      return [{ label: '¿Ya tienes cuenta? Entra a tu cuenta', view: 'entrar' }];
    case 'recuperar':
    case 'restablecer':
      return [{ label: 'Volver a entrar a tu cuenta', view: 'entrar' }];
  }
}

/** Convierte la ruta de la landing y su query en lo que debe abrir el modal; null si no es de acceso. */
export function accessFromRoute(path: string, query: Record<string, string | undefined>): AccessRequest | null {
  const view = ROUTE_VIEWS[path.replace(/^\/+/, '')];
  if (!view) return null;
  return {
    view,
    type: normalizeType(query['app'] ?? query['acceso']),
    volver: query['volver'],
    expirada: !!query['expirada'],
    token: query['token'],
    email: query['email'],
    invite: !!query['invite'],
  };
}

/** Solo rutas internas de la app que pidió el acceso (RN-2). */
export function safeReturnPath(back: string | undefined, app: string | undefined, target: AccountType): string {
  return back?.startsWith('/') && !back.startsWith('//') && (!app || normalizeType(app) === target) ? back : '/';
}

/** El token viaja en el fragmento; ningún servidor lo recibe (RN-3). */
export function handoffUrl(base: string, token: string, volver: string): string {
  return `${base}/entrar#${new URLSearchParams({ token, volver })}`;
}

export interface EntryUrls { business: string; suppliers: string; mobile: string; }

/** Specs 018 y 038: a dónde va una cuenta al entrar. Solo solicitante → app móvil (sin token, RN-1). */
export function entryUrl(res: LoginResponse, back: string | undefined, app: string | undefined, urls: EntryUrls): string {
  if (res.user.type === 'supplier') return handoffUrl(urls.suppliers, res.token, safeReturnPath(back, app, 'suppliers'));
  // Spec 047 · CA-3: con contraseña temporal pasa primero por Business para crear la suya.
  if (!res.user.must_change_password && isRequesterOnly(res.user.companies.flatMap((c) => c.roles))) return urls.mobile;
  return handoffUrl(urls.business, res.token, safeReturnPath(back, app, 'business'));
}
