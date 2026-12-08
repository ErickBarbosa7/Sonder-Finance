/**
 * Spec 076 · Unidades de compra. Copia de `App\Support\Units\Unit` (API), que es la que valida.
 * Las que se cuentan solo aceptan enteros; las que se miden, hasta 2 decimales.
 */
export const UNITS = [
  { value: 'pieza', decimals: false },
  { value: 'caja', decimals: false },
  { value: 'paquete', decimals: false },
  { value: 'juego', decimals: false },
  { value: 'par', decimals: false },
  { value: 'saco', decimals: false },
  { value: 'rollo', decimals: false },
  { value: 'cubeta', decimals: false },
  { value: 'kit', decimals: false },
  { value: 'servicio', decimals: false },
  { value: 'kg', decimals: true },
  { value: 'tonelada', decimals: true },
  { value: 'litro', decimals: true },
  { value: 'metro', decimals: true },
  { value: 'm3', decimals: true },
] as const;

export type UnitValue = (typeof UNITS)[number]['value'];
export const DEFAULT_UNIT: UnitValue = 'pieza';

/** Unidades fuera de la lista (datos anteriores) aceptan decimales, igual que la API. */
export function unitAllowsDecimals(unit: string): boolean {
  return UNITS.find((u) => u.value === unit.trim().toLowerCase())?.decimals ?? true;
}

/** `step` del campo de cantidad según la unidad. */
export function quantityStep(unit: string): string {
  return unitAllowsDecimals(unit) ? '0.01' : '1';
}

/** Mismo mensaje que la API; null si la cantidad cabe en la unidad. */
export function unitQuantityError(unit: string, quantity: number | null | undefined, description: string): string | null {
  if (quantity == null || unitAllowsDecimals(unit) || Number.isInteger(+quantity)) return null;
  return `${description.trim() || 'Este artículo'} se cuenta por ${unit.trim().toLowerCase()}: escribe un número entero.`;
}
