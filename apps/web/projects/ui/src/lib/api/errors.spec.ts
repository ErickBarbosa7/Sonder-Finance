import { HttpErrorResponse } from '@angular/common/http';
import { toApiError } from './errors';

describe('toApiError', () => {
  it('maps Laravel validation errors to first message per field', () => {
    const err = new HttpErrorResponse({
      status: 422,
      error: { message: 'x', errors: { email: ['Correo o contraseña incorrectos.', 'otro'] } },
    });
    expect(toApiError(err)).toEqual({ message: 'Revisa los campos marcados.', fields: { email: 'Correo o contraseña incorrectos.' } });
  });

  it('uses server message for non validation errors', () => {
    const err = new HttpErrorResponse({ status: 403, error: { message: 'Esta cuenta es de proveedor. Entra en Sonder Suppliers.' } });
    expect(toApiError(err).message).toBe('Esta cuenta es de proveedor. Entra en Sonder Suppliers.');
  });

  it('reports network errors in Spanish', () => {
    expect(toApiError(new HttpErrorResponse({ status: 0 })).message).toContain('No hay conexión');
  });
});
