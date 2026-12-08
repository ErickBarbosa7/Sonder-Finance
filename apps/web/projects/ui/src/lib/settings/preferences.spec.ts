import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '../api/api';
import { AuthStore } from '../auth/auth.store';
import { Me } from '../auth/auth.models';
import { DEFAULT_PREFERENCES, PreferencesStore, htmlClasses, readPreferences } from './preferences';

describe('preferences (spec 017)', () => {
  it('reads saved preferences with defaults for missing keys and bad data (CA-5)', () => {
    expect(readPreferences({ getItem: () => JSON.stringify({ theme: 'dark' }) })).toEqual({ ...DEFAULT_PREFERENCES, theme: 'dark' });
    expect(readPreferences({ getItem: () => '{oops' })).toEqual(DEFAULT_PREFERENCES);
    expect(readPreferences({ getItem: () => null })).toEqual(DEFAULT_PREFERENCES);
  });

  it('maps theme and text size to <html> classes (CA-2, CA-3, CA-4)', () => {
    expect(htmlClasses({ theme: 'dark', textSize: 'large' }, false))
      .toEqual({ dark: true, warm: false, 'text-large': true, 'text-xlarge': false });
    expect(htmlClasses({ theme: 'system', textSize: 'xlarge' }, true)['dark']).toBe(true);
    expect(htmlClasses({ theme: 'system', textSize: 'normal' }, false)['dark']).toBe(false);
    expect(htmlClasses({ theme: 'light', textSize: 'normal' }, true)['dark']).toBe(false);
    // Spec 065 · CA-2: cálido es un tema claro aparte.
    expect(htmlClasses({ theme: 'warm', textSize: 'normal' }, true)).toEqual(expect.objectContaining({ warm: true, dark: false }));
    expect(htmlClasses({ theme: 'light', textSize: 'normal' }, false)['warm']).toBe(false);
  });
});

/** Spec 051 · CA-1 a CA-4: las preferencias siguen a la cuenta. */
describe('PreferencesStore account sync (spec 051)', () => {
  const storage = { getItem: () => null, setItem: () => undefined, removeItem: () => undefined };

  function setup(user: Partial<Me> | null) {
    Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
    const me = signal<Me | null>(user as Me | null);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' },
        { provide: AuthStore, useValue: { user: me, isAuthenticated: () => me() !== null } },
      ],
    });
    return { store: TestBed.inject(PreferencesStore), http: TestBed.inject(HttpTestingController) };
  }

  it('CA-2 applies the account preferences when the user loads', () => {
    const { store } = setup({ id: 1, preferences: { theme: 'dark', text_size: 'large' } });
    TestBed.tick();
    expect(store.prefs()).toEqual({ theme: 'dark', textSize: 'large' });
  });

  it('CA-3 keeps the device preferences and uploads them when the account has none', () => {
    const { store, http } = setup({ id: 1, preferences: null });
    TestBed.tick();
    expect(store.prefs()).toEqual(DEFAULT_PREFERENCES);
    http.expectOne('/api/auth/preferences').flush({});
  });

  it('CA-1 saves a change on the account', () => {
    const { store, http } = setup({ id: 1, preferences: { theme: 'light', text_size: 'normal' } });
    TestBed.tick();
    store.set('theme', 'dark');
    const req = http.expectOne('/api/auth/preferences');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ theme: 'dark', text_size: 'normal' });
    req.flush({});
  });

  it('CA-4 keeps the change on the device when saving fails', async () => {
    const { store, http } = setup({ id: 1, preferences: { theme: 'light', text_size: 'normal' } });
    TestBed.tick();
    store.set('theme', 'dark');
    http.expectOne('/api/auth/preferences').error(new ProgressEvent('error'));
    await Promise.resolve();
    expect(store.prefs().theme).toBe('dark');
  });

  it('does not call the API without a session', () => {
    const { store, http } = setup(null);
    store.set('theme', 'dark');
    http.expectNone('/api/auth/preferences');
  });
});
