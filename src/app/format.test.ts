import { describe, expect, it } from 'vitest';
import { formatDate, formatMs } from './format';

describe('format', () => {
  it('formats elapsed milliseconds as m:ss.cc', () => {
    expect(formatMs(0)).toBe('0:00.00');
    expect(formatMs(7420)).toBe('0:07.42');
    expect(formatMs(83_456)).toBe('1:23.45');
    expect(formatMs(600_000)).toBe('10:00.00');
  });
  it('formats ISO dates as MM-DD', () => {
    expect(formatDate('2026-07-21T10:30:00.000Z')).toBe('07-21');
  });
});
