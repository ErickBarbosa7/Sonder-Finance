import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SdRecordList, SdRecordRow } from './record-list';

@Component({
  imports: [SdRecordList, SdRecordRow],
  template: `
    <sd-record-list>
      <li><sd-record-row link="/rfqs/1" eyebrow="ACME · RFQ-1" title="Papel bond" meta="3 artículos">
        <span rowTrailing>$1,200</span>
      </sd-record-row></li>
      <li><sd-record-row title="Invitación de ACME">
        <button rowActions type="button">Aceptar</button>
      </sd-record-row></li>
    </sd-record-list>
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

describe('SdRecordRow', () => {
  it('renders the whole row as a link when link is set (CA-4)', async () => {
    const { el } = await setup();
    const anchors = el.querySelectorAll('a');
    expect(anchors.length).toBe(1);
    expect(anchors[0]!.getAttribute('href')).toBe('/rfqs/1');
    expect(anchors[0]!.textContent).toContain('Papel bond');
    expect(anchors[0]!.textContent).toContain('ACME · RFQ-1');
    expect(anchors[0]!.textContent).toContain('$1,200');
  });

  it('keeps actions outside a link when there is no destination', async () => {
    const { el } = await setup();
    expect(el.querySelectorAll('a').length).toBe(1);
    expect(el.textContent).toContain('Invitación de ACME');
    const accept = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Aceptar'));
    expect(accept?.closest('a')).toBeNull();
  });
});
