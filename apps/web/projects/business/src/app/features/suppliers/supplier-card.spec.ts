import { TestBed } from '@angular/core/testing';
import { SupplierCard } from './supplier-card';

describe('SupplierCard (spec 067)', () => {
  it('CA-3 offers "Invitar de nuevo" for a removed supplier', () => {
    const f = TestBed.createComponent(SupplierCard);
    f.componentRef.setInput('supplier', { id: 1, name: 'Aceros', link: { status: 'removed' } } as never);
    f.componentRef.setInput('canInvite', true);
    f.detectChanges();
    const labels = [...(f.nativeElement as HTMLElement).querySelectorAll('button')].map((b) => b.textContent?.trim());
    expect(labels).toContain('Invitar de nuevo');
    expect(labels).not.toContain('Agregar de nuevo');
  });
});
