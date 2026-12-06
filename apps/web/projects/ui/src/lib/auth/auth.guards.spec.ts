import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { CHANGE_PASSWORD_PATH, passwordChangeGuard } from './auth.guards';
import { AuthStore } from './auth.store';

describe('passwordChangeGuard (spec 047 · CA-3)', () => {
  function run(mustChange: boolean | undefined, url: string) {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthStore, useValue: { user: signal({ must_change_password: mustChange }) } }],
    });
    return TestBed.runInInjectionContext(() => passwordChangeGuard({} as never, { url } as RouterStateSnapshot));
  }
  const path = (r: unknown) => TestBed.inject(Router).serializeUrl(r as UrlTree);

  it('sends a temporary-password session to the change page', () => {
    expect(path(run(true, '/inicio'))).toBe(CHANGE_PASSWORD_PATH);
  });

  it('lets a temporary-password session stay on the change page', () => {
    expect(run(true, CHANGE_PASSWORD_PATH)).toBe(true);
  });

  it('keeps normal sessions out of the change page', () => {
    expect(path(run(false, CHANGE_PASSWORD_PATH))).toBe('/');
  });

  it('lets normal sessions use the app', () => {
    expect(run(undefined, '/inicio')).toBe(true);
  });
});
