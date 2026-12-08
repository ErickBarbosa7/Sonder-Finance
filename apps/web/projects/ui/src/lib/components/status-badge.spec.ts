import { TestBed } from '@angular/core/testing';
import { SdStatusBadge } from './status-badge';

function render(status: string, kind?: 'order') {
  const f = TestBed.createComponent(SdStatusBadge);
  f.componentRef.setInput('status', status);
  if (kind) f.componentRef.setInput('kind', kind);
  f.detectChanges();
  return (f.nativeElement as HTMLElement).textContent?.trim();
}

describe('SdStatusBadge', () => {
  it('spec 071: en órdenes, declined es el proveedor que no puede surtir', () => {
    expect(render('declined', 'order')).toBe('Rechazada por el proveedor');
    expect(render('declined')).toBe('Declinó');
    expect(render('issued', 'order')).toBe('Emitida');
  });
});
