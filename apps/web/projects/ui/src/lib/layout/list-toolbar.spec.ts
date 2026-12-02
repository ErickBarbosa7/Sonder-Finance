import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SdListToolbar } from './list-toolbar';

@Component({
  imports: [SdListToolbar],
  template: `<sd-list-toolbar [(search)]="q" searchPlaceholder="Empresa o folio" searchLabel="Buscar solicitud" [count]="3" countLabel="solicitudes" />`,
})
class Host {
  q = '';
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, input: el.querySelector('input[type=search]') as HTMLInputElement };
}

describe('SdListToolbar', () => {
  it('updates the search model as the user types (CA-2)', async () => {
    const { fixture, input } = await setup();
    expect(input.placeholder).toBe('Empresa o folio');
    input.value = 'ACME';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.componentInstance.q).toBe('ACME');
  });

  it('exposes an accessible label and the result counter', async () => {
    const { el } = await setup();
    expect(el.textContent).toContain('Buscar solicitud');
    expect(el.textContent).toContain('3');
    expect(el.textContent).toContain('solicitudes');
  });
});
