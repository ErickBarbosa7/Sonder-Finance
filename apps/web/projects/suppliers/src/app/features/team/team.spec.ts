import { TeamMember, initials, memberActions, memberState } from './team';

const m = (over: Partial<TeamMember>): TeamMember => ({ id: 1, name: 'Marta Gil', email: 'm@b.mx', phone: null, is_active: true, pending: false, is_me: false, ...over });

describe('team member state (spec 023 · CA-1, CA-3)', () => {
  it('tells active, pending invitation and deactivated people apart', () => {
    expect(memberState(m({}))).toBe('active');
    expect(memberState(m({ pending: true }))).toBe('pending');
    expect(memberState(m({ is_active: false, pending: true }))).toBe('inactive');
  });
});

describe('team actions (spec 023 · CA-3)', () => {
  it('does not let the last active person be deactivated, and says why', () => {
    const only = m({});
    const a = memberActions(only, [only]);
    expect(a.canDeactivate).toBe(false);
    expect(a.why).toContain('al menos una persona activa');
  });
  it('lets a person be deactivated while another stays active', () => {
    const a = m({ id: 1 }), b = m({ id: 2, name: 'Luis' });
    expect(memberActions(a, [a, b]).canDeactivate).toBe(true);
  });
  it('lets a deactivated person be activated and a pending one be resent', () => {
    const off = m({ id: 2, is_active: false }), on = m({ id: 1 });
    expect(memberActions(off, [on, off])).toMatchObject({ canActivate: true, canDeactivate: false, canResend: false });
    const pending = m({ id: 3, pending: true });
    expect(memberActions(pending, [on, pending]).canResend).toBe(true);
    expect(memberActions(on, [on, pending]).canResend).toBe(false);
  });

  it('never offers to resend the invitation to yourself', () => {
    const me = m({ id: 4, pending: true, is_me: true });
    expect(memberActions(me, [me, m({ id: 1 })]).canResend).toBe(false);
  });
});

describe('initials', () => {
  it('uses the first two words', () => {
    expect(initials('marta gil perez')).toBe('MG');
    expect(initials('Luis')).toBe('L');
  });
});
