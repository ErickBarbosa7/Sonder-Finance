import { AccessRequest, ENTERING_LABELS, SIGNUP_CHOICES, TYPE_OPTIONS, entryDestination, accessFromRoute, footerLinks, handoffUrl, normalizeType, safeReturnPath, viewCopy } from './access-state';

describe('access state (spec 029)', () => {
  it('CA-2 asks the account type with plain sentences', () => {
    expect(TYPE_OPTIONS.map((o) => o.title)).toEqual(['Soy una empresa y quiero comprar', 'Soy un proveedor y quiero vender']);
  });

  it('CA-7 says what will happen in every step, with no internal terms', () => {
    expect(viewCopy('entrar', 'business').title).toBe('Entra a tu cuenta');
    expect(viewCopy('crear', 'business').title).toBe('Crea la cuenta de tu empresa');
    expect(viewCopy('crear', 'suppliers').title).toBe('Crea tu cuenta de proveedor');
    expect(viewCopy('restablecer', 'business', true).title).toBe('Crea tu contraseña');
    expect(viewCopy('restablecer', 'business').title).toBe('Elige una contraseña nueva');
    const all = (['entrar', 'crear', 'recuperar', 'restablecer'] as const).flatMap((v) => (['business', 'suppliers'] as const).map((t) => JSON.stringify(viewCopy(v, t))));
    expect(all.join(' ')).not.toContain('Proveedor nuevo');
  });

  it('spec 063 · CA-2 sign in keeps only the forgot-password link; signup lives in the choice cards', () => {
    expect(footerLinks('entrar').map((l) => l.label)).toEqual(['¿Olvidaste tu contraseña?']);
    expect(SIGNUP_CHOICES.map((c) => c.value)).toEqual(['business', 'suppliers']);
  });

  it('spec 063 · CA-4 names where each account enters', () => {
    const res = (type: string, roles: string[]) => ({ token: 't', user: { type, companies: [{ roles }] } }) as never;
    expect(ENTERING_LABELS[entryDestination(res('supplier', []))]).toBe('Entrando a tu panel de proveedor…');
    expect(ENTERING_LABELS[entryDestination(res('company', ['admin']))]).toBe('Entrando a tu panel de empresa…');
    expect(ENTERING_LABELS[entryDestination(res('company', ['requester']))]).toBe('Abriendo la app de Sonder…');
  });

  it('CA-5 recover and reset steps lead back to sign in', () => {
    expect(footerLinks('recuperar')[0]).toEqual({ label: 'Volver a entrar a tu cuenta', view: 'entrar' });
    expect(footerLinks('restablecer')[0]!.view).toBe('entrar');
  });

  it('CA-9 maps the landing routes to modal views and keeps their params', () => {
    expect(accessFromRoute('iniciar-sesion', { app: 'suppliers', volver: '/inicio' })).toMatchObject<Partial<AccessRequest>>({ view: 'entrar', type: 'suppliers', volver: '/inicio' });
    expect(accessFromRoute('/crear-cuenta', {})).toMatchObject({ view: 'crear', type: 'business' });
    expect(accessFromRoute('restablecer', { token: 't', email: 'a@b.mx', invite: '1' })).toMatchObject({ view: 'restablecer', token: 't', email: 'a@b.mx', invite: true });
    expect(accessFromRoute('precios', {})).toBeNull();
  });

  it('accepts both spellings of the account type', () => {
    expect(normalizeType('proveedores')).toBe('suppliers');
    expect(normalizeType('suppliers')).toBe('suppliers');
    expect(normalizeType('empresas')).toBe('business');
    expect(normalizeType(undefined)).toBe('business');
  });

  it('RN-2 only returns to internal paths of the requested app', () => {
    expect(safeReturnPath('/cotizaciones/4', 'business', 'business')).toBe('/cotizaciones/4');
    expect(safeReturnPath('//evil.com', undefined, 'business')).toBe('/');
    expect(safeReturnPath('https://evil.com', undefined, 'business')).toBe('/');
    expect(safeReturnPath('/rfqs/1', 'suppliers', 'business')).toBe('/');
    expect(safeReturnPath(undefined, undefined, 'suppliers')).toBe('/');
  });

  it('RN-3 puts the token in the fragment, never in the query', () => {
    const url = handoffUrl('http://localhost:4200', 'abc', '/inicio');
    expect(url).toBe('http://localhost:4200/entrar#token=abc&volver=%2Finicio');
    expect(url.split('#')[0]).not.toContain('abc');
  });
});
