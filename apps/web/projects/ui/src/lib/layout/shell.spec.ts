import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LucideHouse, LucideUsers } from '@lucide/angular';
import { AuthStore } from '../auth/auth.store';
import { NavGroup, SdShell, panelName } from './shell';
import { VisitedSections } from './visited-sections';

describe('panel identity', () => {
  it('names the supplier panel "Proveedores" and the company panel "Empresas"', () => {
    expect(panelName('Suppliers')).toBe('Proveedores');
    expect(panelName('Business')).toBe('Empresas');
  });
});

@Component({ template: '' })
class Blank {}

const NAV: NavGroup[] = [{ title: 'Principal', items: [
  { label: 'Inicio', path: '/inicio', icon: LucideHouse },
  { label: 'Usuarios', path: '/usuarios', icon: LucideUsers },
] }];

describe('SdShell (spec 042)', () => {
  const visited = signal<ReadonlySet<string>>(new Set(['/inicio']));
  const ready = signal(true);
  const fake = { visited, ready, load: () => undefined, visit: () => undefined };

  function render() {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', component: Blank }]),
        { provide: VisitedSections, useValue: fake },
        { provide: AuthStore, useValue: { user: signal({ id: 1 }) } },
      ],
    });
    const f = TestBed.createComponent(SdShell);
    f.componentRef.setInput('product', 'Business');
    f.componentRef.setInput('nav', NAV);
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  }

  beforeEach(() => { visited.set(new Set(['/inicio'])); ready.set(true); });

  it('shows the panel name as plain text, without the "Panel de" card (CA-1)', () => {
    const el = render();
    const badge = el.querySelector('[data-testid="panel-badge"]')!;
    expect(badge.textContent).toContain('Empresas');
    expect(badge.textContent).not.toContain('Panel de');
    expect(el.textContent).not.toContain('⌘K');
  });

  it('marks unvisited sections and counts what is left (CA-9, CA-11, CA-12)', () => {
    const el = render();
    expect(el.querySelectorAll('[data-testid="unvisited-dot"]').length).toBe(1);
    expect(el.querySelector('[data-testid="tour-progress"]')!.textContent).toContain('Te faltan 1 de 2 apartados');
  });

  it('hides dots and counter when everything was visited or the API failed (CA-11, CA-13)', () => {
    visited.set(new Set(['/inicio', '/usuarios']));
    let el = render();
    expect(el.querySelector('[data-testid="tour-progress"]')).toBeNull();

    TestBed.resetTestingModule();
    visited.set(new Set());
    ready.set(false);
    el = render();
    expect(el.querySelectorAll('[data-testid="unvisited-dot"]').length).toBe(0);
    expect(el.querySelector('[data-testid="tour-progress"]')).toBeNull();
  });
});
