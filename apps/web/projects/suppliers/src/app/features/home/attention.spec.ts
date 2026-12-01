import { attentionView, setupCount, winRateText } from './attention';
import { AttentionItem } from '../portal/portal.api';

const now = new Date('2026-12-03T12:00:00Z');
const item = (over: Partial<AttentionItem>): AttentionItem => ({ kind: 'quote', id: 1, title: 'x', company: 'Hotel', due_at: null, link: '/rfqs/1', ...over });

describe('attention view (020 · CA-2)', () => {
  it('marks a quote closing within 48 h as urgent', () => {
    expect(attentionView(item({ due_at: '2026-12-04T12:00:00Z' }), now).urgent).toBe(true);
    expect(attentionView(item({ due_at: '2026-12-10T12:00:00Z' }), now).urgent).toBe(false);
  });
  it('names each kind of pending item', () => {
    expect(attentionView(item({ kind: 'invitation' }), now)).toMatchObject({ label: 'Invitación', action: 'Responder' });
    expect(attentionView(item({ kind: 'review' }), now)).toMatchObject({ label: 'Revisa tu cotización', action: 'Revisar' });
    expect(attentionView(item({ kind: 'order' }), now)).toMatchObject({ label: 'Orden nueva', action: 'Aceptar' });
  });
});

describe('home helpers (020 · CA-1, CA-3)', () => {
  const stats = { to_quote: 0, closing_48h: 0, orders_to_deliver: 0, won_90d: 0, resolved_90d: 0, win_rate: null as number | null };
  it('shows "Sin datos" until there are resolved quotations', () => {
    expect(winRateText(stats)).toBe('Sin datos');
    expect(winRateText({ ...stats, win_rate: 67 })).toBe('67%');
  });
  it('counts completed first steps', () => {
    expect(setupCount({ profile: true, categories: true, first_invitation: false, first_quotation: false })).toBe(2);
  });
});
