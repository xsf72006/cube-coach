import { describe, expect, it } from 'vitest';
import { REASON_KEYS } from '../core';
import { REASONS, UI_STRINGS, defaultLang, fmt } from './i18n';

const NOTATION = /\b[UDFBRL]['2]?\b/;

describe('i18n', () => {
  it('both languages cover every UI key with non-empty text', () => {
    const enKeys = Object.keys(UI_STRINGS.en).sort();
    const zhKeys = Object.keys(UI_STRINGS.zh).sort();
    expect(zhKeys).toEqual(enKeys);
    for (const lang of ['en', 'zh'] as const) {
      for (const [k, v] of Object.entries(UI_STRINGS[lang])) {
        expect(v.length, `${lang}:${k}`).toBeGreaterThan(0);
        expect(v, `${lang}:${k}`).not.toMatch(NOTATION);
        expect(v.toLowerCase()).not.toContain('rubik');
      }
    }
  });

  it('both languages cover every reason key', () => {
    for (const lang of ['en', 'zh'] as const) {
      for (const key of REASON_KEYS) {
        expect(REASONS[lang][key].length, `${lang}:${key}`).toBeGreaterThan(0);
        expect(REASONS[lang][key]).not.toMatch(NOTATION);
      }
    }
  });

  it('fmt substitutes placeholders', () => {
    expect(fmt('Solved in {time} with {n} hints', { time: '1:02.33', n: 2 }))
      .toBe('Solved in 1:02.33 with 2 hints');
  });

  it('defaultLang picks zh for Traditional-Chinese locales, en otherwise', () => {
    expect(defaultLang('zh-HK')).toBe('zh');
    expect(defaultLang('zh-Hant-TW')).toBe('zh');
    expect(defaultLang('zh')).toBe('zh');
    expect(defaultLang('en-GB')).toBe('en');
    expect(defaultLang('ja')).toBe('en');
  });
});
