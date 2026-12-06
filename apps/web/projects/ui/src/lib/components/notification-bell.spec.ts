import { unreadBadge } from './notification-bell';

describe('unreadBadge', () => {
  it('hides the badge when there is nothing unread (CA-3)', () => {
    expect(unreadBadge(0)).toBeNull();
  });

  it('shows the count up to 9 and 9+ after (CA-2)', () => {
    expect(unreadBadge(3)).toBe('3');
    expect(unreadBadge(9)).toBe('9');
    expect(unreadBadge(42)).toBe('9+');
  });

  it('never renders "undefined" when the API sends no counter', () => {
    expect(unreadBadge(undefined)).toBeNull();
    expect(unreadBadge(null)).toBeNull();
    expect(unreadBadge(Number.NaN)).toBeNull();
  });
});
