import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch()),
    provideRouter([
      { path: '', title: 'Sonder · Compras entre empresas y proveedores', loadComponent: () => import('./home').then((m) => m.HomePage) },
      { path: 'iniciar-sesion', title: 'Iniciar sesión · Sonder', loadComponent: () => import('./login').then((m) => m.LoginPage) },
      { path: 'crear-cuenta', title: 'Crea la cuenta de tu empresa · Sonder', loadComponent: () => import('./signup').then((m) => m.SignupPage) },
      { path: '**', redirectTo: '' },
    ], withComponentInputBinding(), withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' })),
    { provide: LOCALE_ID, useValue: 'es-MX' },
  ],
};
