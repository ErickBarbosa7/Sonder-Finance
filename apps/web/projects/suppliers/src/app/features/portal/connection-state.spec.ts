import { MESSAGE_LIMIT, companyAction, sentLabel } from './connection-state';

describe('companyAction (028 · CA-2, CA-7)', () => {
  it('lets the supplier request a connection when nothing exists yet', () => {
    expect(companyAction({ link_status: null })).toMatchObject({ label: 'Pedir conexión', canRequest: true });
    expect(companyAction({ link_status: 'rejected' }).canRequest).toBe(true);
  });
  it('blocks a second request and says why', () => {
    expect(companyAction({ link_status: 'requested' })).toMatchObject({ label: 'Solicitud enviada', canRequest: false });
    expect(companyAction({ link_status: 'active' }).canRequest).toBe(false);
  });
  it('points to the invitation when the company invited first', () => {
    const a = companyAction({ link_status: 'invited' });
    expect(a.canRequest).toBe(false);
    expect(a.hint).toContain('Invitaciones');
  });
});

describe('sent requests (028 · CA-3)', () => {
  it('labels the three outcomes in Spanish', () => {
    expect(sentLabel('pending').label).toBe('Pendiente');
    expect(sentLabel('accepted').label).toBe('Aceptada');
    expect(sentLabel('rejected').label).toBe('No aceptada');
  });
  it('limits the message to 300 characters', () => { expect(MESSAGE_LIMIT).toBe(300); });
});
