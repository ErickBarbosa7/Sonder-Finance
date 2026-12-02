import { TestBed } from '@angular/core/testing';
import { SdCategoryPicker } from './category-picker';

const options = [{ value: 'cleaning', label: 'Limpieza' }, { value: 'office', label: 'Papelería y oficina' }];

describe('SdCategoryPicker (spec 030 · CA-1)', () => {
  function render(value: string[], extra: Record<string, unknown> = {}) {
    const f = TestBed.createComponent(SdCategoryPicker);
    f.componentRef.setInput('options', options);
    f.componentRef.setInput('value', value);
    for (const [k, v] of Object.entries(extra)) f.componentRef.setInput(k, v);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const click = (label: string) => { [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(label))!.click(); f.detectChanges(); };
    const type = (text: string) => { const i = el.querySelector('#custom-category') as HTMLInputElement; i.value = text; i.dispatchEvent(new Event('input')); f.detectChanges(); };
    return { f, el, click, type };
  }

  it('does not offer to write a category unless it is allowed', () => {
    expect(render([]).el.textContent).not.toContain('Otra categoría');
  });

  it('adds a category of its own as one more selected chip', () => {
    const { f, el, click, type } = render(['cleaning'], { allowCustom: true });
    click('Otra categoría');
    type('Uniformes de gala');
    click('Agregar');
    expect(f.componentInstance.value()).toEqual(['cleaning', 'Uniformes de gala']);
    expect(el.textContent).toContain('Uniformes de gala');
  });

  it('shows the categories of its own that already came saved, and lets the user remove them', () => {
    const { f, el, click } = render(['Cortinas'], { allowCustom: true });
    expect(el.textContent).toContain('Cortinas');
    click('Cortinas');
    expect(f.componentInstance.value()).toEqual([]);
  });

  it('warns when the text is not valid or the limit is reached (CA-2, CA-3)', () => {
    const { el, click, type } = render(['a1', 'b2'], { allowCustom: true, max: 2 });
    click('Otra categoría');
    type('Cortinas');
    click('Agregar');
    expect(el.textContent).toContain('Elige hasta 2 categorías.');
    type('<x>');
    click('Agregar');
    expect(el.textContent).toContain('Usa solo letras, números y espacios.');
  });
});
