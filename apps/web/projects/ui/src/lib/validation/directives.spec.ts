import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { SdCharCount } from './char-count';
import { SdMoney, SdPhone, SdRfc } from './directives';

@Component({
  imports: [FormsModule, SdPhone, SdRfc, SdMoney, SdCharCount],
  template: `
    <input id="p" sdPhone [(ngModel)]="phone" name="p" />
    <input id="r" sdRfc [(ngModel)]="rfc" name="r" />
    <input id="m" sdMoney [(ngModel)]="money" name="m" />
    <sd-char-count [value]="text()" [max]="300" />`,
})
class Host { phone = ''; rfc = ''; money = ''; text = signal('hola'); }

function type(el: HTMLInputElement, value: string) {
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('validation directives (spec 031)', () => {
  it('cleans what is typed or pasted and updates the model', async () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    const q = (id: string) => root.querySelector<HTMLInputElement>('#' + id)!;

    type(q('p'), '477-123 4567abc99');
    type(q('r'), 'bdc-160404tt1');
    type(q('m'), '12.3456');
    await f.whenStable();

    expect(q('p').value).toBe('4771234567');
    expect(f.componentInstance.phone).toBe('4771234567');
    expect(q('r').value).toBe('BDC160404TT1');
    expect(f.componentInstance.rfc).toBe('BDC160404TT1');
    expect(q('m').value).toBe('12.34');
    expect(q('p').getAttribute('inputmode')).toBe('numeric');
    expect(q('p').getAttribute('maxlength')).toBe('10');
    expect(root.querySelector('sd-char-count')!.textContent!.trim()).toBe('4/300');
  });
});
