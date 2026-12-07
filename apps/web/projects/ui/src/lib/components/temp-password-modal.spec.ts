import { TestBed } from '@angular/core/testing';
import { SdTempPasswordModal } from './temp-password-modal';

function setup(inputs: Record<string, unknown> = {}) {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
  const fixture = TestBed.createComponent(SdTempPasswordModal);
  fixture.componentRef.setInput('open', true);
  for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

describe('SdTempPasswordModal (spec 053 · CA-2, CA-5, CA-13)', () => {
  it('shows the generated password once, with a copy button', () => {
    const { el } = setup({ name: 'Rosa Gil', issued: 'Abc12345xyz9' });
    expect(el.textContent).toContain('Abc12345xyz9');
    expect(el.textContent).toContain('Solo se muestra ahora');
    expect(el.textContent).toContain('Copiar');
  });

  it('asks for an optional password before issuing and emits null when left empty', () => {
    const { fixture, el } = setup({ name: 'Rosa Gil' });
    const emitted: (string | null)[] = [];
    fixture.componentInstance.confirm.subscribe((v) => emitted.push(v));
    const confirm = [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('Asignar contraseña'))!;
    confirm.click();
    expect(emitted).toEqual([null]);
  });

  it('uses reset wording for accounts that were already active (CA-13)', () => {
    const { el } = setup({ name: 'Rosa Gil', reset: true });
    expect(el.textContent).toContain('Restablecer contraseña');
  });
});
