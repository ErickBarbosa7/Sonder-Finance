import { visibilityBlockers } from './company.api';

describe('visibilityBlockers (028 · CA-1)', () => {
  it('asks for categories and a description before publishing', () => {
    expect(visibilityBlockers({ directory_categories: [], directory_description: '  ' })).toHaveLength(2);
  });
  it('passes once the company says what it buys', () => {
    expect(visibilityBlockers({ directory_categories: ['cleaning'], directory_description: 'Blancos y limpieza' })).toEqual([]);
  });
});
