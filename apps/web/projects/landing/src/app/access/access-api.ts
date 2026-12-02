import { HttpErrorResponse } from '@angular/common/http';

/** Primer mensaje útil de un error de la API (`errors.<campo>[0]` o `message`). */
export function apiMessage(e: unknown, fallback: string): string {
  if (!(e instanceof HttpErrorResponse)) return fallback;
  const errors = e.error?.errors as Record<string, string[]> | undefined;
  return (errors ? Object.values(errors)[0]?.[0] : undefined) ?? e.error?.message ?? fallback;
}

export const CONNECTION_ERROR = 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.';
