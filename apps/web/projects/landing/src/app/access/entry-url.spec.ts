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

  it('suppliers keep going to Suppliers', () => {
    expect(entryUrl(res('supplier', []), undefined, undefined, urls)).toMatch(/^https:\/\/s\.test\/entrar#/);
  });
});
