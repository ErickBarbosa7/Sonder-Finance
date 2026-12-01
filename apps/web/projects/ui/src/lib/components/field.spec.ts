import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SdInput } from './field';

@Component({
  imports: [SdInput],
  template: `<select sdInput>@for (u of units; track u) { <option [value]="u">{{ u }}</option> }</select>`,
})
class Host { units = ['pieza', 'caja', 'kg']; }

describe('SdInput on <select> (regresión spec 015)', () => {
  it('keeps the projected options', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const options = (fixture.nativeElement as HTMLElement).querySelectorAll('select option');
    expect(Array.from(options).map((o) => o.textContent?.trim())).toEqual(['pieza', 'caja', 'kg']);
  });
});
