import { NEXT_ACTION } from './orders.api';

describe('NEXT_ACTION', () => {
  it('covers every step the supplier can take (RN-3)', () => {
    expect(Object.keys(NEXT_ACTION)).toEqual(['accepted', 'in_progress', 'delivered']);
  });
});
