import { HttpErrorResponse } from '@angular/common/http';

export interface ApiError {
  message: string;
  fields: Record<string, string>;
}

/** Convierte un error HTTP de Laravel en mensaje general + errores por campo. */
export function toApiError(err: unknown): ApiError {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return { message: 'No hay conexión con el servidor. Revisa tu internet.', fields: {} };
    const body = err.error as { message?: string; errors?: Record<string, string[]> } | null;
    const fields = Object.fromEntries(Object.entries(body?.errors ?? {}).map(([k, v]) => [k, v[0]]));
    const message =
      err.status === 422 ? 'Revisa los campos marcados.' : body?.message ?? 'Ocurrió un error inesperado. Inténtalo de nuevo.';
    return { message, fields };
  }
  return { message: 'Ocurrió un error inesperado. Inténtalo de nuevo.', fields: {} };
}
