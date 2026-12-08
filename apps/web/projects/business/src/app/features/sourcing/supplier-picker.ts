/** Spec 068: lógica pura del selector de proveedores al solicitar cotizaciones. */

/** Proveedores recomendados para tener con qué comparar (spec 068 · RN-3). */
export const RECOMMENDED_SUPPLIERS = 3;

export interface PickableSupplier {
  id: number;
  name: string;
  city: string | null;
  categories: { value: string; label: string }[];
}

export interface CategoryCount { value: string; label: string; count: number; }

/** Minúsculas y sin acentos, para buscar "Papeleria" y encontrar "Papelería". */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** CA-1, CA-2: filtra por texto (nombre, ciudad, categoría) y por categoría elegida. */
export function filterSuppliers<T extends PickableSupplier>(list: T[], query: string, category: string | null): T[] {
  const q = normalize(query);
  return list.filter((s) => {
    if (category && !s.categories.some((c) => c.value === category)) return false;
    if (!q) return true;
    const haystack = normalize([s.name, s.city ?? '', ...s.categories.map((c) => c.label)].join(' '));
    return haystack.includes(q);
  });
}

/** CA-2: categorías presentes en la lista, con cuántos proveedores tiene cada una, de más a menos. */
export function categoryCounts(list: PickableSupplier[]): CategoryCount[] {
  const map = new Map<string, CategoryCount>();
  for (const s of list) {
    for (const c of s.categories) {
      const row = map.get(c.value) ?? { value: c.value, label: c.label, count: 0 };
      row.count++;
      map.set(c.value, row);
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es'));
}
