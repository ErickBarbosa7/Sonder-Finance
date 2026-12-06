import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL, CLIENT_APP } from 'ui';
import { OnboardSupplierModal } from './onboard-supplier-modal';

function setup() {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }, { provide: CLIENT_APP, useValue: 'web' }] });
  const f = TestBed.createComponent(OnboardSupplierModal);
  f.detectChanges();
  return { f, root: f.nativeElement as HTMLElement };
}

const label = (root: HTMLElement, id: string) => root.querySelector(`label[for="${id}"]`)!.textContent ?? '';

describe('OnboardSupplierModal (spec 043)', () => {
  it('shows the access choice first and talks about creating, not inviting (CA-1, CA-7)', () => {
    const { root } = setup();
    const text = root.textContent ?? '';
    expect(root.querySelector('[data-testid="access-choice"]')).not.toBeNull();
    expect(text).toContain('Nuevo proveedor');
    expect(text).toContain('Crear proveedor');
    expect(text.toLowerCase()).not.toContain('invitar');
    const radios = root.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    expect(radios.length).toBe(2);
    expect(radios[0].checked).toBe(true);
  });

  it('groups fields under Empresa, Contacto and Categorías (CA-2)', () => {
    const { root } = setup();
    const titles = [...root.querySelectorAll('h3')].map((e) => e.textContent?.trim().replace(/\s*\*$/, ''));
    expect(titles).toEqual(['Empresa', 'Contacto', 'Categorías']);
  });

  it('makes contact optional when the supplier has no access (CA-3)', () => {
    const { f, root } = setup();
    expect(label(root, 's-email')).toContain('*');
    root.querySelectorAll<HTMLInputElement>('input[type="radio"]')[1].dispatchEvent(new Event('change'));
    f.detectChanges();
    expect(label(root, 's-email')).not.toContain('*');
    expect(label(root, 's-email')).toContain('Opcional');
    expect(label(root, 's-contact-first')).toContain('Opcional');
    expect(label(root, 's-contact-last')).toContain('Opcional');
  });

  it('hides the access choice when editing (CA-4)', () => {
    const { f, root } = setup();
    f.componentInstance.load({ id: 1, name: 'Acme', legal_name: 'Acme SA', rfc: 'AAA010101AAA', contact_name: 'Ana', email: 'a@b.mx', phone: null, city: null, categories: [], has_portal: true } as never);
    f.detectChanges();
    expect(root.querySelector('[data-testid="access-choice"]')).toBeNull();
    expect(root.textContent).toContain('Empresa');
  });

  it('focuses the first field with an error (CA-6)', async () => {
    const { f, root } = setup();
    document.body.appendChild(root);
    root.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    f.detectChanges();
    await Promise.resolve();
    expect(document.activeElement?.id).toBe('s-name');
    root.remove();
  });
});
