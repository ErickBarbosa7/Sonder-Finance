import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { SdSelect, SelectOption } from './select';

@Component({
  imports: [SdSelect, FormsModule],
  template: `<sd-select [(ngModel)]="value" [options]="options" placeholder="Elige" />`,
})
class Host {
  value: string | null = null;
  options: SelectOption<string>[] = [{ value: 'low', label: 'Baja' }, { value: 'high', label: 'Alta', hint: 'Pronto' }, { value: 'x', label: 'Off', disabled: true }];
}

async function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, button: el.querySelector('button[role=combobox]') as HTMLButtonElement };
}

describe('SdSelect', () => {
  it('shows the placeholder, opens a listbox and selects with click', async () => {
    const { fixture, el, button } = await setup();
    expect(button.textContent).toContain('Elige');

    button.click();
    fixture.detectChanges();
    const options = el.querySelectorAll('[role=option]');
    expect(Array.from(options).map((o) => o.textContent?.trim().replace(/\s+/g, ' '))).toEqual(['Baja', 'AltaPronto', 'Off']);

    (options[1] as HTMLElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.value).toBe('high');
    expect(el.querySelector('[role=listbox]')).toBeNull();
    expect(button.textContent).toContain('Alta');
  });

  it('ignores disabled options and supports the keyboard', async () => {
    const { fixture, el, button } = await setup();
    button.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    fixture.detectChanges();
    const list = el.querySelector('[role=listbox]') as HTMLElement;
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();
    expect(fixture.componentInstance.value).toBeNull();

    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();
    expect(fixture.componentInstance.value).toBe('low');
  });
});
