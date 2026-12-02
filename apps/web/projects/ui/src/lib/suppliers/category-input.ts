import { Category } from './suppliers.models';

/** Spec 030: mismas reglas que la API para una categoría propia. */
export const CUSTOM_CATEGORY_MAX = 40;
const CUSTOM_REGEX = /^[\p{L}\p{N} .,&/-]+$/u;

export interface AddCategoryResult { value: string[]; error: string | null }

/**
 * Agrega una categoría escrita a mano a la selección. Limpia espacios, usa la de la lista si coincide
 * (por nombre o valor), no admite repetidas ni pasarse del tope.
 */
export function addCustomCategory(current: string[], raw: string, options: Category[], max?: number): AddCategoryResult {
  const text = raw.replace(/\s+/g, ' ').trim();
  if (text.length < 2) return { value: current, error: 'Escribe al menos 2 letras.' };
  if (text.length > CUSTOM_CATEGORY_MAX) return { value: current, error: `Usa hasta ${CUSTOM_CATEGORY_MAX} caracteres.` };
  if (!CUSTOM_REGEX.test(text)) return { value: current, error: 'Usa solo letras, números y espacios.' };

  const needle = text.toLowerCase();
  const known = options.find((o) => o.value.toLowerCase() === needle || o.label.toLowerCase() === needle);
  const next = known?.value ?? text;
  if (current.some((c) => c.toLowerCase() === next.toLowerCase())) return { value: current, error: 'Ya agregaste esa categoría.' };
  if (max !== undefined && current.length >= max) return { value: current, error: `Elige hasta ${max} categorías.` };
  return { value: [...current, next], error: null };
}

/** Las seleccionadas que no están en la lista: son las propias. */
export function customCategories(value: string[], options: Category[]): string[] {
  const known = new Set(options.map((o) => o.value));
  return value.filter((v) => !known.has(v));
}
