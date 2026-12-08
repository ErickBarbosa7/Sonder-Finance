import { RFQ_FILTERS, noQuoteMessage, rfqFilterOf, rfqMatchesFilter, supplierRfqState } from './rfqs.api';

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
  it('shows "Cotización corregida" when the supplier revised it (021 · CA-5)', () => {
    const q = { id: 1, status: 'submitted' as const, total: '1', revised_at: '2026-12-03T10:00:00Z' };
    expect(supplierRfqState({ ...base, quotation: q }).label).toBe('Cotización corregida');
  });
  it('shows the result without any competitor data (021 · CA-6)', () => {
    expect(supplierRfqState({ ...base, status: 'awarded', quotation: { id: 1, status: 'selected', total: '1' } }).label).toBe('¡Ganaste!');
    expect(supplierRfqState({ ...base, status: 'awarded', quotation: { id: 1, status: 'discarded', total: '1' } }).label).toBe('No seleccionada');
  });
});

describe('rfq filters (021 · CA-1)', () => {
  const base = { status: 'open' as const, accepting_quotes: true, invite_status: 'viewed' as const };
  const sent = { id: 1, status: 'submitted' as const, total: '1' };

  it('buckets each request into exactly one filter', () => {
    expect(rfqFilterOf({ ...base, quotation: null })).toBe('por_cotizar');
    expect(rfqFilterOf({ ...base, quotation: sent })).toBe('enviadas');
    expect(rfqFilterOf({ ...base, status: 'awarded', quotation: { ...sent, status: 'selected' } })).toBe('ganadas');
    expect(rfqFilterOf({ ...base, status: 'awarded', quotation: { ...sent, status: 'discarded' } })).toBe('no_seleccionadas');
    expect(rfqFilterOf({ ...base, accepting_quotes: false, quotation: null })).toBe('cerradas');
  });
  it('"todas" matches everything and the five named filters exist', () => {
    expect(rfqMatchesFilter({ ...base, quotation: null }, 'todas')).toBe(true);
    expect(rfqMatchesFilter({ ...base, quotation: null }, 'enviadas')).toBe(false);
    expect(RFQ_FILTERS.map((f) => f.label)).toEqual(['Todas', 'Por cotizar', 'Enviadas', 'Ganadas', 'No seleccionadas', 'Cerradas']);
  });
});

describe("noQuoteMessage (spec 060)", () => {
  it("explains why there is no quotation", () => {
    expect(noQuoteMessage({ invite_status: "declined", status: "open" }, "Constructora")).toBe("Declinaste cotizar esta solicitud. Constructora ya fue avisada.");
    expect(noQuoteMessage({ invite_status: "viewed", status: "cancelled" }, "Constructora")).toBe("Constructora canceló esta solicitud. Ya no necesitas cotizar.");
    expect(noQuoteMessage({ invite_status: "viewed", status: "awarded" }, "Constructora")).toBe("Esta solicitud cerró sin que enviaras una cotización.");
  });
});

describe('cotización de quien no pudo surtir (spec 071)', () => {
  it('se muestra como cerrada, no como ganada', () => {
    expect(supplierRfqState({ status: 'open', accepting_quotes: false, invite_status: 'quoted', quotation: { id: 1, status: 'withdrawn', total: '10' } }))
      .toEqual({ label: 'No pudiste surtir', tone: 'closed' });
  });
});
