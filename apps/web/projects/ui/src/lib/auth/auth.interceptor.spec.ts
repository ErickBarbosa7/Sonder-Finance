import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { authInterceptor, skipSessionRefresh } from './auth.interceptor';
import { AuthStore } from './auth.store';

describe('authInterceptor · recarga la sesión tras un cambio', () => {
  let refresh: ReturnType<typeof vi.fn>;
  let http: HttpClient;
  let ctrl: HttpTestingController;

  beforeEach(() => {
    refresh = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthStore, useValue: { token: () => 't', company: () => null, refresh, clear: vi.fn() } },
        { provide: Router, useValue: { navigate: vi.fn() } },
      ],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
  });

  async function call(method: 'GET' | 'PUT', url: string, background = false, status = 200) {
    const p = firstValueFrom(http.request(method, url, { body: {}, context: background ? skipSessionRefresh() : undefined })).catch(() => null);
    ctrl.expectOne(url).flush({}, { status, statusText: status === 200 ? 'OK' : 'Error' });
    await p;
  }

  it('recarga el usuario al editar datos (p. ej. el nombre de la empresa)', async () => {
    await call('PUT', '/api/company');
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('no recarga en lecturas, rutas de sesión, peticiones de fondo ni errores', async () => {
    await call('GET', '/api/company');
    await call('PUT', '/api/auth/preferences');
    await call('PUT', '/api/me/visited-sections', true);
    await call('PUT', '/api/company', false, 422);
    expect(refresh).not.toHaveBeenCalled();
  });
});
