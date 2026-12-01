import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { AuthStore } from '../auth/auth.store';
import { GLOSSARY, HelpStore } from './help';

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length() { return this.data.size; }
  clear() { this.data.clear(); }
  getItem(k: string) { return this.data.get(k) ?? null; }
  key(i: number) { return [...this.data.keys()][i] ?? null; }
  removeItem(k: string) { this.data.delete(k); }
  setItem(k: string, v: string) { this.data.set(k, String(v)); }
}

describe('HelpStore (spec 014 · CA-2, CA-7)', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true });
    TestBed.configureTestingModule({ providers: [{ provide: AuthStore, useValue: { user: signal({ id: 7 }) } }] });
  });

  it('remembers seen topics per user and resets them', () => {
    const store = TestBed.inject(HelpStore);
    expect(store.seen('comparison')).toBe(false);
    store.markSeen('comparison');
    expect(store.seen('comparison')).toBe(true);
    expect(localStorage.getItem('sonder.help.7.comparison')).toBe('1');

    localStorage.setItem('other.key', 'x');
    store.reset();
    expect(store.seen('comparison')).toBe(false);
    expect(localStorage.getItem('other.key')).toBe('x');
  });
});

describe('GLOSSARY (spec 014 · CA-3, CA-4)', () => {
  it('explains every term in one or two sentences without the RFQ acronym', () => {
    for (const { text } of Object.values(GLOSSARY)) {
      const sentences = text.split(/(?<=\.)\s/).length;
      expect(sentences).toBeLessThanOrEqual(2);
      expect(text).not.toContain('RFQ');
    }
  });
});
