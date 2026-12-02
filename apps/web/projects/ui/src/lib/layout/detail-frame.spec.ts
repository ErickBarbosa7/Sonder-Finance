import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SdDetailFrame } from './detail-frame';

@Component({
  imports: [SdDetailFrame],
  template: `
    <sd-detail-frame backLabel="Órdenes de compra" backPath="/ordenes" [aside]="true">
      <div detailHeading><h1>OC-100</h1></div>
      <div detailActions><button type="button">Aceptar</button></div>
      <div>Artículos</div>
      <div detailAside>Historial</div>
    </sd-detail-frame>
  `,
})
class Host {}

async function setup() {
  await TestBed.configureTestingModule({ imports: [Host], providers: [provideRouter([])] }).compileComponents();
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  return { el: fixture.nativeElement as HTMLElement };
}

describe('SdDetailFrame', () => {
  it('shows the way back, the heading and the actions (CA-5)', async () => {
    const { el } = await setup();
    const back = el.querySelector('a')!;
    expect(back.getAttribute('href')).toBe('/ordenes');
    expect(back.textContent).toContain('Órdenes de compra');
    expect(el.querySelector('h1')!.textContent).toBe('OC-100');
    expect(Array.from(el.querySelectorAll('button')).map((b) => b.textContent)).toContain('Aceptar');
  });

  it('places the aside next to the main column only when requested', async () => {
    const { el } = await setup();
    expect(el.textContent).toContain('Historial');
    expect(el.querySelector('.lg\\:grid-cols-3')).toBeTruthy();
  });
});
