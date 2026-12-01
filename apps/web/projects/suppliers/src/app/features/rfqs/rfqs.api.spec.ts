import { supplierRfqState } from './rfqs.api';

describe('supplierRfqState', () => {
  const base = { status: 'open' as const, accepting_quotes: true, invite_status: 'viewed' as const, quotation: null };

  it('asks to quote when open and not answered', () => {
    expect(supplierRfqState(base)).toEqual({ label: 'Por cotizar', tone: 'action' });
  });
  it('shows result after award', () => {
    expect(supplierRfqState({ ...base, status: 'awarded', quotation: { id: 1, status: 'selected', total: '1' } }).tone).toBe('won');
    expect(supplierRfqState({ ...base, status: 'awarded', quotation: { id: 1, status: 'discarded', total: '1' } }).tone).toBe('lost');
  });
  it('closed when due passed without quote', () => {
    expect(supplierRfqState({ ...base, accepting_quotes: false }).label).toBe('Cerrada');
  });
  it('declined', () => {
    expect(supplierRfqState({ ...base, invite_status: 'declined' }).label).toBe('Declinaste');
  });
});
