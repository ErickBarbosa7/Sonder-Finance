import { matchesQuery, filterByQuery } from './search';

describe('search', () => {
  const rows = [
    { folio: 'RFQ-100', title: 'Papel bond', company: 'ACME' },
    { folio: 'RFQ-200', title: 'Tóner', company: 'Globex' },
  ];

  it('returns every row when the query is empty', () => {
    expect(filterByQuery(rows, '  ', (r) => [r.folio, r.title, r.company])).toEqual(rows);
  });

  it('matches by company, folio or title without case (CA-3)', () => {
    expect(filterByQuery(rows, 'acme', (r) => [r.company, r.folio, r.title])).toEqual([rows[0]]);
    expect(filterByQuery(rows, 'rfq-2', (r) => [r.company, r.folio, r.title])).toEqual([rows[1]]);
    expect(filterByQuery(rows, 'papel', (r) => [r.company, r.folio, r.title])).toEqual([rows[0]]);
  });

  it('returns nothing when there is no match', () => {
    expect(filterByQuery(rows, 'nada', (r) => [r.company, r.folio, r.title])).toEqual([]);
    expect(matchesQuery('nada', 'ACME')).toBe(false);
    expect(matchesQuery('', undefined)).toBe(true);
  });
});
