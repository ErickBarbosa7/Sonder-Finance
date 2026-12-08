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

describe('companyAction (spec 075)', () => {
  it('CA-2 shows the date instead of the button while the supplier must wait', () => {
    expect(companyAction({ link_status: 'removed', retry_at: '2027-01-06' })).toMatchObject({ label: 'Podrás pedirlo el 6 de enero', canRequest: false });
  });
  it('CA-3 shows the button again once the wait is over', () => {
    expect(companyAction({ link_status: 'removed', retry_at: null })).toMatchObject({ label: 'Pedir conexión', canRequest: true });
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
