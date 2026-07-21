import { describe, expect, it } from 'vitest';
import { STAGES, CASE_KEYS } from '../core';
import { STAGE_CONTENT, STAGE_ORDER, CASE_CONTENT } from './curriculum';

const NOTATION = /\b[UDFBRL]['2]?\b/;

describe('curriculum', () => {
  it('covers all 7 pipeline stages in order for both languages', () => {
    expect(STAGE_ORDER).toEqual(STAGES.map((s) => s.key));
    for (const lang of ['en', 'zh'] as const) {
      for (const key of STAGE_ORDER) {
        const c = STAGE_CONTENT[lang][key];
        expect(c.name.length, `${lang}:${key}`).toBeGreaterThan(0);
        expect(c.intro.length).toBeGreaterThan(40); // a real 2-3 sentence intro
        expect(c.goal.length).toBeGreaterThan(10);
        for (const text of [c.name, c.intro, c.goal]) {
          expect(text).not.toMatch(NOTATION);
          expect(text.toLowerCase()).not.toContain('rubik');
        }
      }
    }
  });
});

describe('case content', () => {
  it('every case has substantial situation and recap copy in both languages', () => {
    for (const lang of ['en', 'zh'] as const) {
      for (const key of CASE_KEYS) {
        expect(CASE_CONTENT[lang][key].situation.length, `${lang} ${key}`).toBeGreaterThan(10);
        expect(CASE_CONTENT[lang][key].recap.length, `${lang} ${key}`).toBeGreaterThan(5);
      }
    }
  });

  it('case copy contains no move notation and no trademark', () => {
    for (const lang of ['en', 'zh'] as const) {
      for (const key of CASE_KEYS) {
        const text = CASE_CONTENT[lang][key].situation + CASE_CONTENT[lang][key].recap;
        expect(text).not.toMatch(/\b[UDFBRL]['2]/);
        expect(text).not.toMatch(/\b[UDFBRL]\b/);
        expect(text.toLowerCase()).not.toContain('rubik');
      }
    }
  });
});
