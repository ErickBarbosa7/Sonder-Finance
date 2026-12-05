import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from 'ui';
import { TeamPage } from './team-page';

/** Spec 031 · CA-1, CA-3, CA-6 en la página Equipo. */
describe('TeamPage invite form (spec 031)', () => {
  it('cleans the phone, blocks bad names and does not call the API', async () => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }] });
    const f = TestBed.createComponent(TeamPage);
    f.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.match((r) => r.url.endsWith('/supplier/team')).forEach((r) => r.flush({ data: [] }));
    await f.whenStable();
    (f.componentInstance as unknown as { openInvite(): void }).openInvite();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();

    const root = f.nativeElement as HTMLElement;
    const set = (id: string, value: string) => {
      const el = root.querySelector<HTMLInputElement>('#' + id)!;
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return el;
    };
    expect(set('m-phone', '477-123 4567xx99').value).toBe('4771234567');
    expect(root.querySelector('#m-phone')!.getAttribute('maxlength')).toBe('10');
    expect(root.querySelector('#m-first-name')!.getAttribute('maxlength')).toBe('60');
    expect(root.querySelector('#m-last-name')!.getAttribute('maxlength')).toBe('60');

    set('m-first-name', 'Ana 2');
    expect(root.querySelector<HTMLInputElement>('#m-first-name')!.value).toBe('Ana ');
    set('m-last-name', 'Torres');
    set('m-email', 'ana@prueba.test');
    set('m-phone', '12');
    f.detectChanges();
    root.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    f.detectChanges();
    expect(root.textContent).toContain('Escribe 10 dígitos.');
    expect(http.match((r) => r.method === 'POST').length).toBe(0);
  });
});
