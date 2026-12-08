import { AccountType } from './access/access-state';

/** Textos y datos de ejemplo de la landing (spec 064). Sin Angular: se prueban solos. */
export interface Quotation { supplier: string; total: number; days: number; }
export interface Audience { id: string; type: AccountType; title: string; text: string; action: string; }
export interface Faq { q: string; a: string; }

export const HERO = {
  title: 'Compara cotizaciones y compra mejor.',
  text: 'Pide precios a tus proveedores, velos lado a lado y elige con los números enfrente.',
  primary: 'Crear cuenta de empresa',
  secondary: 'Soy proveedor',
};

export const PREVIEW = { caption: 'Ejemplo · Blancos y sábanas', note: 'Total con IVA', cheapest: 'La más barata', fastest: 'Entrega más rápida', days: 'días' };

export const QUOTATIONS: Quotation[] = [
  { supplier: 'Blancos del Centro', total: 51643.2, days: 8 },
  { supplier: 'Textiles Bajío', total: 54496.8, days: 3 },
  { supplier: 'Amenidades Premium', total: 60204.0, days: 5 },
];

export const AUDIENCES_TITLE = 'Hecho para los dos lados de la compra';
export const AUDIENCES: Audience[] = [
  {
    id: 'empresas', type: 'business', title: 'Para empresas',
    text: 'Tu equipo pide lo que necesita desde el celular, el administrador lo autoriza y compras compara cotizaciones antes de emitir la orden. Todo queda registrado.',
    action: 'Crear cuenta de empresa',
  },
  {
    id: 'proveedores', type: 'suppliers', title: 'Para proveedores',
    text: 'Recibe solicitudes de empresas, envía tu cotización en minutos y da seguimiento a tus órdenes de compra. Sin costo.',
    action: 'Crear cuenta de proveedor',
  },
];

export const FAQ_TITLE = 'Preguntas frecuentes';
export const FAQS: Faq[] = [
  { q: '¿Cuánto cuesta para los proveedores?', a: 'Nada. Registrarte, cotizar y recibir órdenes de compra es gratis.' },
  { q: '¿Mis proveedores necesitan una cuenta en Sonder?', a: 'No es obligatorio. Si un proveedor no quiere usar Sonder, compras anota su cotización y compite igual que las demás.' },
  { q: '¿Otras empresas pueden ver mis datos?', a: 'No. Cada empresa solo ve su propia información. Los proveedores nunca ven los precios de otros proveedores.' },
];

export const CLOSING = { title: 'Tu próxima compra, con los precios lado a lado.', action: 'Empezar ahora' };
