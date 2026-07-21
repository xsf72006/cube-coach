import { describe, expect, it } from 'vitest';
import { STAGES } from '../core';
import { STAGE_CONTENT, STAGE_ORDER } from './curriculum';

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
