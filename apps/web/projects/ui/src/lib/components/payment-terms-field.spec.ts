import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { PAYMENT_TERMS, PAYMENT_TERMS_OTHER_LABEL, SdPaymentTerms } from './payment-terms-field';

@Component({
  imports: [FormsModule, SdPaymentTerms],
  template: `<sd-payment-terms inputId="t" name="t" [(ngModel)]="value" />`,
})
class Host { value = signal<string>(PAYMENT_TERMS[0]); }

describe('SdPaymentTerms (spec 070)', () => {
  async function render(initial: string) {
    const f = TestBed.createComponent(Host);
    f.componentInstance.value.set(initial);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    return { f, el };
  }

  function pick(f: ReturnType<typeof TestBed.createComponent<Host>>, el: HTMLElement, label: string) {
    (el.querySelector('#t') as HTMLButtonElement).click();
    f.detectChanges();
    [...el.querySelectorAll('[role="option"]')].find((o) => o.textContent?.includes(label))!.dispatchEvent(new Event('click'));
    f.detectChanges();
  }

  it('CA-1 lists the common terms plus "Otro" and keeps a listed value without a text box', async () => {
    const { f, el } = await render('Crédito 30 días');
    (el.querySelector('#t') as HTMLButtonElement).click();
    f.detectChanges();
    const labels = [...el.querySelectorAll('[role="option"]')].map((o) => o.textContent?.trim());
    expect(labels).toEqual([...PAYMENT_TERMS, PAYMENT_TERMS_OTHER_LABEL]);
    expect(el.querySelector('#t-other')).toBeNull();
  });

  it('CA-2 "Otro" shows a text box and the typed text becomes the value', async () => {
    const { f, el } = await render('Contado');
    pick(f, el, PAYMENT_TERMS_OTHER_LABEL);
    const box = el.querySelector('#t-other') as HTMLInputElement;
    expect(box).not.toBeNull();
    box.value = 'Crédito 45 días';
    box.dispatchEvent(new Event('input'));
    expect(f.componentInstance.value()).toBe('Crédito 45 días');
  });

  it('CA-3 a saved value that is not in the list opens as "Otro" with its text', async () => {
    const { el } = await render('Pago en 3 parcialidades');
    expect((el.querySelector('#t-other') as HTMLInputElement).value).toBe('Pago en 3 parcialidades');
  });
});
