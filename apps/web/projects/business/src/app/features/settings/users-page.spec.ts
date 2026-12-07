import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL, AuthStore, CLIENT_APP, Me } from 'ui';
import { UsersPage } from './users-page';

const USERS = [
  { id: 1, name: 'Ana Admin', email: 'ana@t.mx', phone: null, department: null, roles: ['admin'], is_active: true, pending: false },
  { id: 2, name: 'Luis Compras', email: 'luis@t.mx', phone: null, department: { id: 7, name: 'Compras' }, roles: ['buyer'], is_active: true, pending: false },
];
const DEPARTMENTS = [{ id: 7, name: 'Compras' }, { id: 8, name: 'Obra' }];
const tick = () => new Promise((r) => setTimeout(r, 0));

/** Spec 057: asignar o cambiar el departamento desde Usuarios. */
describe('UsersPage department (spec 057)', () => {
  async function setup() {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }, { provide: CLIENT_APP, useValue: 'web' }] });
    TestBed.inject(AuthStore).user.set({ id: 1, name: 'Ana Admin', email: 'ana@t.mx', companies: [] } as unknown as Me);
    const f = TestBed.createComponent(UsersPage);
    f.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.match((r) => r.url === '/api/users').forEach((r) => r.flush({ data: USERS }));
    http.match((r) => r.url === '/api/departments').forEach((r) => r.flush({ data: DEPARTMENTS }));
    await tick();
    f.detectChanges();
    return { f, http, root: f.nativeElement as HTMLElement };
  }

  const openMenu = (f: { detectChanges(): void }, root: HTMLElement, name: string) => {
    root.querySelector<HTMLButtonElement>(`button[aria-label="Más acciones para ${name}"]`)!.click();
    f.detectChanges();
  };
  const menuItems = (root: HTMLElement) => [...root.querySelectorAll('[role="menuitem"]')].map((b) => b.textContent?.trim());

  it('CA-1 every row has a menu with "Cambiar departamento"', async () => {
    const { f, root } = await setup();
    openMenu(f, root, 'Luis Compras');
    expect(menuItems(root)).toContain('Cambiar departamento');
    expect(menuItems(root)).toContain('Restablecer contraseña');
  });

  it('CA-5 the own row offers the department but no account actions', async () => {
    const { f, root } = await setup();
    openMenu(f, root, 'Ana Admin');
    expect(menuItems(root)).toEqual(['Cambiar departamento']);
  });

  it('CA-3 saving sends the chosen department and reloads the list', async () => {
    const { f, http, root } = await setup();
    openMenu(f, root, 'Luis Compras');
    [...root.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')].find((b) => b.textContent?.includes('Cambiar departamento'))!.click();
    f.detectChanges();
    const page = f.componentInstance as unknown as { deptValue: { (): number | null; set(v: number | null): void }; saveDepartment(): Promise<void> };
    expect(page.deptValue()).toBe(7);
    page.deptValue.set(8);
    const saved = page.saveDepartment();
    const req = http.expectOne('/api/users/2');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ department_id: 8 });
    req.flush({ data: { ...USERS[1], department: { id: 8, name: 'Obra' } } });
    await saved;
    await tick();
    f.detectChanges();
    expect(http.match((r) => r.url === '/api/users')).toHaveLength(1);
  });

  it('CA-4 "Sin departamento" sends null', async () => {
    const { f, http, root } = await setup();
    openMenu(f, root, 'Luis Compras');
    [...root.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')].find((b) => b.textContent?.includes('Cambiar departamento'))!.click();
    const page = f.componentInstance as unknown as { deptValue: { set(v: number | null): void }; saveDepartment(): Promise<void> };
    page.deptValue.set(null);
    const saved = page.saveDepartment();
    const req = http.expectOne('/api/users/2');
    expect(req.request.body).toEqual({ department_id: null });
    req.flush({ data: { ...USERS[1], department: null } });
    await saved;
    await tick();
    f.detectChanges();
    expect(http.match((r) => r.url === '/api/users')).toHaveLength(1);
  });
});
