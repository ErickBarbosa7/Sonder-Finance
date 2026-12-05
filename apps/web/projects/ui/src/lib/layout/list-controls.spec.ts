import { TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import {
  DEFAULT_LIST_FILTERS, ListFilterState, SdListControls, applyListFilters, listFilterApiParams, listFilterParams, parseListFilters, rangeBounds,
} from './list-controls';

const rows = [
  { name: 'Zapatos', at: '2026-11-01T10:00:00Z', amount: 100 },
  { name: 'Árboles', at: '2026-11-15T10:00:00Z', amount: 900 },
  { name: 'Ñandú', at: '2026-12-01T10:00:00Z', amount: 500 },
];
const get = { date: (r: typeof rows[0]) => r.at, name: (r: typeof rows[0]) => r.name, amount: (r: typeof rows[0]) => r.amount };
const s = (p: Partial<ListFilterState>): ListFilterState => ({ ...DEFAULT_LIST_FILTERS, ...p });
const names = (st: ListFilterState) => applyListFilters(rows, st, get).map((r) => r.name);

describe('spec 044 · ordenar y filtrar listas', () => {
  it('ordena por fecha, nombre en español y monto (CA-1, RN-1, RN-3)', () => {
    expect(names(s({}))).toEqual(['Ñandú', 'Árboles', 'Zapatos']);
    expect(names(s({ sort: 'oldest' }))).toEqual(['Zapatos', 'Árboles', 'Ñandú']);
    expect(names(s({ sort: 'name_asc' }))).toEqual(['Árboles', 'Ñandú', 'Zapatos']);
    expect(names(s({ sort: 'amount_desc' }))).toEqual(['Árboles', 'Ñandú', 'Zapatos']);
  });

  it('filtra por rango inclusivo (CA-2)', () => {
    expect(names(s({ range: 'custom', from: '2026-11-15', to: '2026-12-01' }))).toEqual(['Ñandú', 'Árboles']);
    const now = new Date(2026, 11, 5);
    expect(rangeBounds({ range: '7d', from: '', to: '' }, now)).toEqual({ from: '2026-11-29', to: '2026-12-05' });
    expect(rangeBounds({ range: 'month', from: '', to: '' }, now)).toEqual({ from: '2026-12-01', to: '2026-12-05' });
  });

  it('conserva el estado en la URL e ignora valores desconocidos (CA-4)', () => {
    const st = s({ sort: 'name_desc', range: 'custom', from: '2026-11-01', to: '2026-11-30' });
    expect(parseListFilters(listFilterParams(st) as never)).toEqual(st);
    expect(parseListFilters({ orden: 'drop', fecha: 'x', desde: 'mal' })).toEqual(DEFAULT_LIST_FILTERS);
    expect(listFilterParams(DEFAULT_LIST_FILTERS)).toEqual({ orden: null, fecha: null, desde: null, hasta: null });
    expect(listFilterApiParams(s({ sort: 'oldest', range: 'custom', from: '2026-11-01' }))).toEqual({ sort: 'oldest', from: '2026-11-01' });
  });

  it('muestra chips y limpia filtros (CA-3, CA-6)', () => {
    @Component({ imports: [SdListControls], template: `<sd-list-controls [state]="st()" (stateChange)="st.set($event)" />` })
    class Host { st = signal(s({ sort: 'name_asc', range: '7d' })); }
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('ul[aria-label="Filtros activos"]')?.textContent).toContain('Nombre A–Z');
    expect(el.querySelectorAll('label').length).toBe(2);
    (el.querySelector('button[aria-label="Quitar Nombre A–Z"]') as HTMLButtonElement).click();
    expect(f.componentInstance.st().sort).toBe('recent');
    f.detectChanges();
    const clear = [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('Limpiar filtros'))!;
    clear.click();
    expect(f.componentInstance.st()).toEqual(DEFAULT_LIST_FILTERS);
  });
});
