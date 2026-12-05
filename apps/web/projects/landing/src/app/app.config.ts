import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch()),
    provideRouter([
      { path: '', title: 'Sonder · Compras entre empresas y proveedores', loadComponent: () => import('./home').then((m) => m.HomePage) },
      // Spec 029: todo el acceso vive en el modal de la landing; estas rutas solo lo abren en la vista que toca.
      ...['iniciar-sesion', 'crear-cuenta', 'recuperar', 'restablecer'].map((path) => ({
        path, title: 'Acceso · Sonder', loadComponent: () => import('./home').then((m) => m.HomePage),
      })),
      // Spec 040 · requisitos de Google Play.
      { path: 'privacidad', title: 'Política de privacidad · Sonder', loadComponent: () => import('./privacidad').then((m) => m.PrivacidadPage) },
      { path: 'eliminar-cuenta', title: 'Eliminar cuenta · Sonder', loadComponent: () => import('./eliminar-cuenta').then((m) => m.EliminarCuentaPage) },
      { path: '**', redirectTo: '' },
    ], withComponentInputBinding(), withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' })),
    { provide: LOCALE_ID, useValue: 'es-MX' },
  ],
};
