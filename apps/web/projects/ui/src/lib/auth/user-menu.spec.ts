import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL } from '../api/api';
import { AuthStore, CLIENT_APP } from './auth.store';
import { Me } from './auth.models';
import { SdUserMenu } from './user-menu';

/** Spec 061: el menú del perfil se cierra con clic fuera o con Esc. */
describe('SdUserMenu', () => {
  function setup() {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }, { provide: CLIENT_APP, useValue: 'web' }] });
    TestBed.inject(AuthStore).user.set({ id: 1, name: 'Ana Admin', email: 'ana@t.mx', companies: [] } as unknown as Me);
    const f = TestBed.createComponent(SdUserMenu);
    document.body.append(f.nativeElement);
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    const trigger = root.querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')!;
    const isOpen = () => !!root.querySelector('[role="menu"]');
    return { f, root, trigger, isOpen };
  }

  it('CA-1 opens and closes with its own button', () => {
    const { f, trigger, isOpen } = setup();
    trigger.click();
    f.detectChanges();
    expect(isOpen()).toBe(true);
    trigger.click();
    f.detectChanges();
    expect(isOpen()).toBe(false);
  });

  it('CA-2 closes when clicking anywhere outside', () => {
    const { f, trigger, isOpen } = setup();
    trigger.click();
    f.detectChanges();
    document.body.click();
    f.detectChanges();
    expect(isOpen()).toBe(false);
  });

  it('CA-3 stays open when clicking inside the menu', () => {
    const { f, trigger, root, isOpen } = setup();
    trigger.click();
    f.detectChanges();
    root.querySelector<HTMLElement>('[role="menu"]')!.click();
    f.detectChanges();
    expect(isOpen()).toBe(true);
  });

  it('CA-4 closes with Escape and returns focus to the button', () => {
    const { f, trigger, isOpen } = setup();
    trigger.click();
    f.detectChanges();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    f.detectChanges();
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });
});
