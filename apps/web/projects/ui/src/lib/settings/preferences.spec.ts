import { DEFAULT_PREFERENCES, htmlClasses, readPreferences } from './preferences';

describe('preferences (spec 017)', () => {
  it('reads saved preferences with defaults for missing keys and bad data (CA-5)', () => {
    expect(readPreferences({ getItem: () => JSON.stringify({ theme: 'dark' }) })).toEqual({ ...DEFAULT_PREFERENCES, theme: 'dark' });
    expect(readPreferences({ getItem: () => '{oops' })).toEqual(DEFAULT_PREFERENCES);
    expect(readPreferences({ getItem: () => null })).toEqual(DEFAULT_PREFERENCES);
  });

  it('maps theme, text size and motion to <html> classes (CA-2, CA-3, CA-4)', () => {
    expect(htmlClasses({ theme: 'dark', textSize: 'large', reduceMotion: true }, false))
      .toEqual({ dark: true, 'text-large': true, 'text-xlarge': false, 'reduce-motion': true });
    expect(htmlClasses({ theme: 'system', textSize: 'xlarge', reduceMotion: false }, true)['dark']).toBe(true);
    expect(htmlClasses({ theme: 'system', textSize: 'normal', reduceMotion: false }, false)['dark']).toBe(false);
    expect(htmlClasses({ theme: 'light', textSize: 'normal', reduceMotion: false }, true)['dark']).toBe(false);
  });
});
