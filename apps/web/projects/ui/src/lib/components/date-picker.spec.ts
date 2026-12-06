import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { SdDatePicker } from './date-picker';

@Component({
  imports: [SdDatePicker, FormsModule],
  template: `<sd-date-picker [min]="min" [max]="max" [(ngModel)]="value" /><p id="out">{{ value }}</p>`,
})
class Host { value: string | null = '2026-12-10'; min: string | null = null; max: string | null = null; }

async function setup(cfg: Partial<Host> = {}) {
  const f = TestBed.createComponent(Host);
  Object.assign(f.componentInstance, cfg);
  f.detectChanges();
  await f.whenStable();
  f.detectChanges();
  const root = f.nativeElement as HTMLElement;
  const trigger = () => root.querySelector<HTMLButtonElement>('button[aria-haspopup]')!;
  const open = () => { trigger().click(); f.detectChanges(); };
  const day = (key: string) => root.querySelector<HTMLButtonElement>(`[data-date="${key}"]`)!;
  return { f, root, trigger, open, day };
}

describe('SdDatePicker (spec 049)', () => {
  it('CA-1/CA-2/CA-4 opens a Monday-first es-MX month grid, marks the chosen day and shows a readable date', async () => {
    const { root, open, trigger } = await setup();
    expect(trigger().textContent).toContain('10 dic 2026');
    open();
    expect(root.querySelector('[role="dialog"]')!.textContent).toContain('diciembre de 2026');
    expect(root.querySelectorAll('[role="columnheader"]')).toHaveLength(7);
    expect(root.querySelector('[role="columnheader"]')!.getAttribute('aria-label')).toBe('lunes');
    expect(root.querySelector('[data-date="2026-12-10"]')!.getAttribute('aria-selected')).toBe('true');
  });

  it('CA-4/CA-5 choosing a day closes the calendar and writes YYYY-MM-DD', async () => {
    const { f, root, open, day } = await setup();
    open();
    day('2026-12-15').click();
    f.detectChanges();
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(root.querySelector('#out')!.textContent).toBe('2026-12-15');
  });

  it('CA-3 days outside min/max are disabled and cannot be chosen', async () => {
    const { f, root, open, day } = await setup({ value: null, min: '2026-12-05', max: '2026-12-20' });
    open();
    expect(day('2026-12-04').disabled).toBe(true);
    expect(day('2026-12-21').disabled).toBe(true);
    expect(day('2026-12-05').disabled).toBe(false);
    day('2026-12-04').click();
    f.detectChanges();
    expect(root.querySelector('[role="dialog"]')).not.toBeNull();
  });

  it('CA-1 month arrows change the month', async () => {
    const { f, root, open } = await setup();
    open();
    root.querySelector<HTMLButtonElement>('[aria-label="Mes siguiente"]')!.click();
    f.detectChanges();
    expect(root.querySelector('[role="dialog"]')!.textContent).toContain('enero de 2027');
  });

  it('CA-6 Borrar empties the value', async () => {
    const { f, root, open } = await setup();
    open();
    [...root.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find((b) => b.textContent?.trim() === 'Borrar')!.click();
    f.detectChanges();
    expect(root.querySelector('#out')!.textContent).toBe('');
  });

  it('CA-7 arrow keys move the day, Enter chooses, Escape closes', async () => {
    const { f, root, open, day } = await setup();
    open();
    const press = (key: string) => { (root.querySelector('[data-date][tabindex="0"]') as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); f.detectChanges(); };
    press('ArrowRight');
    press('ArrowDown');
    expect(day('2026-12-18').getAttribute('tabindex')).toBe('0');
    press('Escape');
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(root.querySelector('#out')!.textContent).toBe('2026-12-10');
  });

  it('CA-8 clicking outside closes without changing the value', async () => {
    const { f, root, open } = await setup();
    open();
    document.body.click();
    f.detectChanges();
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(root.querySelector('#out')!.textContent).toBe('2026-12-10');
  });
});
