import { SUPPLIERS_HELP } from './core/help-content';
import { ApplicationConfig, LOCALE_ID, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { API_URL, CLIENT_APP, authInterceptor, HELP_CONTENT, PreferencesStore, LANDING_URL } from 'ui';
import { routes } from './app.routes';
import { environment } from '../environments/environment';

registerLocaleData(localeEsMx);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideAppInitializer(() => { inject(PreferencesStore); }), // spec 017
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    { provide: CLIENT_APP, useValue: 'suppliers' },
    { provide: LOCALE_ID, useValue: 'es-MX' },
    { provide: HELP_CONTENT, useValue: SUPPLIERS_HELP },
    { provide: API_URL, useValue: environment.apiUrl },
    { provide: LANDING_URL, useValue: environment.landingUrl }, // spec 018
  ],
};
