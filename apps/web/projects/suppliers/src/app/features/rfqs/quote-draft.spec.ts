import { QuoteDraft, clearDraft, loadDraft, saveDraft } from './quote-draft';

const draft: QuoteDraft = {
  prices: { 1: 90 }, itemNotes: { 1: 'Marca X' }, taxRate: 16, deliveryDays: 3,
  paymentTerms: 'Contado', validUntil: '2026-12-20', notes: 'Flete incluido',
};

function memory() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

describe('quote draft (021 · CA-2)', () => {
  it('recovers what was saved for the same request', () => {
    const s = memory();
    saveDraft(7, draft, s);
    expect(loadDraft(7, s)).toEqual(draft);
  });
  it('keeps drafts of different requests apart', () => {
    const s = memory();
    saveDraft(7, draft, s);
    expect(loadDraft(8, s)).toBeNull();
  });
  it('clears the draft once the quotation is sent', () => {
    const s = memory();
    saveDraft(7, draft, s);
    clearDraft(7, s);
    expect(loadDraft(7, s)).toBeNull();
  });
  it('never throws when storage is blocked or corrupt', () => {
    const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } };
    expect(() => saveDraft(7, draft, broken)).not.toThrow();
    expect(loadDraft(7, broken)).toBeNull();
    expect(() => clearDraft(7, broken)).not.toThrow();
    expect(loadDraft(7, { getItem: () => '{not json' })).toBeNull();
  });
});
