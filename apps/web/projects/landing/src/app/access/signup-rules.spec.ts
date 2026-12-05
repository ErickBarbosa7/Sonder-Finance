import { MAX_CATEGORIES, accountErrors, categoryErrors, companyErrors, passwordStrength, stepOfError, supplierBusinessErrors } from './signup-rules';

describe('signup rules (spec 029)', () => {
  it('CA-3 company step: needs a name; RFC is optional but must be valid', () => {
    expect(companyErrors({ name: ' ', rfc: '' })).toEqual({ 'company.name': 'Escribe el nombre de tu empresa.' });
    expect(companyErrors({ name: 'Hotel', rfc: '123' })['company.rfc']).toBe('El RFC no tiene un formato válido.');
    expect(companyErrors({ name: 'Hotel', rfc: 'HBA010101AAA' })).toEqual({});
  });

  it('account step: name, valid email and matching password of 8+ characters', () => {
    const ok = { firstName: 'Ana', lastName: 'Torres', email: 'ana@mail.mx', password: 'secreto123', confirm: 'secreto123' };
    expect(accountErrors(ok, 'user')).toEqual({});
    expect(accountErrors({ ...ok, password: 'corta', confirm: 'corta' }, 'user')['user.password']).toContain('8 caracteres');
    expect(accountErrors({ ...ok, confirm: 'otra' }, 'user')['user.password']).toBe('Las contraseñas no coinciden.');
    expect(Object.keys(accountErrors({ ...ok, firstName: '', email: 'x' }, 'user')).sort()).toEqual(['user.email', 'user.first_name']);
    expect(accountErrors({ ...ok, lastName: '' }, 'user')['user.last_name']).toBe('Escribe tu apellido.');
  });

  it('CA-4 supplier business step requires RFC, legal name, sales email and phone', () => {
    const errors = supplierBusinessErrors({ name: '', legal_name: '', rfc: 'x', email: '', phone: '' });
    expect(Object.keys(errors).sort()).toEqual(['supplier.email', 'supplier.legal_name', 'supplier.name', 'supplier.phone', 'supplier.rfc']);
    expect(supplierBusinessErrors({ name: 'Blancos', legal_name: 'Blancos SA', rfc: 'BDC160404TT1', email: 'v@b.mx', phone: '4771234567' })).toEqual({});
  });

  it('CA-4 supplier needs between 1 and 6 categories', () => {
    expect(categoryErrors([])['supplier.categories']).toBe('Elige al menos una categoría.');
    expect(categoryErrors(['a'])).toEqual({});
    expect(categoryErrors(Array(MAX_CATEGORIES + 1).fill('a'))['supplier.categories']).toContain('hasta 6');
  });

  it('rates password strength', () => {
    expect(passwordStrength('').label).toBe('Mínimo 8 caracteres, con letras y números.');
    expect(passwordStrength('abc12345').score).toBe(2);
    expect(passwordStrength('Secreto-1234-xyz').label).toBe('Excelente contraseña.');
  });

  it('takes the user back to the step where the server found the first error', () => {
    const map = { user: 0, supplier: 1 };
    expect(stepOfError(['supplier.rfc'], map)).toBe(1);
    expect(stepOfError(['supplier.rfc', 'user.email'], map)).toBe(0);
    expect(stepOfError(['otro'], map)).toBe(0);
  });

  it('spec 031: rejects digits in person names and phones that are not 10 digits', () => {
    const ok = { firstName: 'Ana', lastName: 'Torres', email: 'ana@mail.mx', password: 'secreto123', confirm: 'secreto123' };
    expect(accountErrors({ ...ok, firstName: 'Ana 2' }, 'user')['user.first_name']).toBe('Solo letras y espacios.');
    const biz = { name: 'Blancos', legal_name: 'Blancos SA', rfc: 'BDC160404TT1', email: 'v@b.mx', phone: '4771234567' };
    expect(supplierBusinessErrors(biz)).toEqual({});
    expect(supplierBusinessErrors({ ...biz, phone: '477-123' })['supplier.phone']).toBe('Escribe 10 dígitos.');
  });
});
