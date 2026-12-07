import { CLIENT_TABS, clientSummary, clientTabOf, isClientTab, normalizeClientTab } from './clients';

describe('client tabs (spec 024 · CA-1)', () => {
  it('has Activos, Invitaciones and Anteriores plus Descubrir and Enviadas from 028', () => {
    expect(CLIENT_TABS.map((t) => t.label)).toEqual(['Activos', 'Invitaciones', 'Anteriores', 'Descubrir', 'Enviadas']);
  });
  it('puts each link in one tab: rejected and removed are former clients', () => {
    expect(clientTabOf('active')).toBe('active');
    expect(clientTabOf('invited')).toBe('invitations');
    expect(clientTabOf('rejected')).toBe('former');
    expect(clientTabOf('removed')).toBe('former');
  });
  it('accepts only known tabs from the URL', () => {
    expect(isClientTab('former')).toBe(true);
    expect(isClientTab('nope')).toBe(false);
    expect(isClientTab(undefined)).toBe(false);
  });
});

describe('client summary (spec 024 · CA-2)', () => {
  it('says since when, requests received, quotations won and orders in progress', () => {
    const text = clientSummary({ rfqs_received: 3, quotations_won: 1, orders_open: 2 }, '2026-10-15T12:00:00Z');
    expect(text).toContain('Cliente desde');
    expect(text).toContain('oct');
    expect(text).toContain('3 solicitudes · 1 cotización ganada · 2 órdenes en curso');
  });
  it('uses the singular and works without data', () => {
    expect(clientSummary({ rfqs_received: 1, quotations_won: 0, orders_open: 1 }, null)).toBe('1 solicitud · 0 cotizaciones ganadas · 1 orden en curso');
    expect(clientSummary(undefined, undefined)).toBe('0 solicitudes · 0 cotizaciones ganadas · 0 órdenes en curso');
  });
});

describe('links from notifications open the right client tab', () => {
  it('accepts the old `invitaciones` link and the new `invitations` one', () => {
    expect(isClientTab(normalizeClientTab('invitaciones'))).toBe(true);
    expect(normalizeClientTab('invitaciones')).toBe('invitations');
    expect(normalizeClientTab('sent')).toBe('sent');
    expect(isClientTab(normalizeClientTab('algo-raro'))).toBe(false);
  });
});
