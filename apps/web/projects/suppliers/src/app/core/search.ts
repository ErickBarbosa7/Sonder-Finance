/** Búsqueda en cliente de la plantilla Supplier (026 · CA-3). */
export function matchesQuery(query: string, ...fields: (string | null | undefined)[]): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return fields.some((field) => (field ?? '').toLowerCase().includes(needle));
}

export function filterByQuery<T>(items: readonly T[], query: string, fields: (item: T) => (string | null | undefined)[]): T[] {
  if (!query.trim()) return [...items];
  return items.filter((item) => matchesQuery(query, ...fields(item)));
}
