import { CompanyRole, LoginResponse } from 'ui';
import { entryUrl } from './access-state';

const urls = { business: 'https://b.test', suppliers: 'https://s.test', mobile: 'https://m.test' };
const res = (type: 'company' | 'supplier', roles: CompanyRole[][]): LoginResponse => ({
  token: 't0k',
  user: { id: 1, name: 'A', email: 'a@x.mx', type, companies: roles.map((r, i) => ({ id: i + 1, name: 'E', roles: r })) } as never,
});

describe('entry destination (spec 038)', () => {
  it('CA-1, CA-2: requester-only account goes to the mobile app, without token', () => {
    expect(entryUrl(res('company', [['requester']]), '/solicitudes', 'business', urls)).toBe('https://m.test');
  });

  it('CA-3: any other role keeps going to Business', () => {
    expect(entryUrl(res('company', [['requester', 'buyer']]), undefined, undefined, urls)).toMatch(/^https:\/\/b\.test\/entrar#token=t0k/);
    expect(entryUrl(res('company', [['requester'], ['admin']]), undefined, undefined, urls)).toMatch(/^https:\/\/b\.test/);
  });

  it('spec 054 · CA-7: a requester-only with a temporary password goes to the mobile app', () => {
    const base = res('company', [['requester']]);
    const temp = { ...base, user: { ...base.user, must_change_password: true } } as LoginResponse;
    expect(entryUrl(temp, undefined, undefined, urls)).toBe('https://m.test');
  });

  it('spec 047 · CA-3: any other role with a temporary password still goes through Business', () => {
    const base = res('company', [['requester', 'buyer']]);
    const temp = { ...base, user: { ...base.user, must_change_password: true } } as LoginResponse;
    expect(entryUrl(temp, undefined, undefined, urls)).toMatch(/^https:\/\/b\.test\/entrar#token=t0k/);
  });

  it('suppliers keep going to Suppliers', () => {
    expect(entryUrl(res('supplier', []), undefined, undefined, urls)).toMatch(/^https:\/\/s\.test\/entrar#/);
  });
});
