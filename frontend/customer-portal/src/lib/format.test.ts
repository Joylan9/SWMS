import { describe, expect, it } from 'vitest';
import { formatDate, formatRupees } from './format';

describe('format', () => {
  it('formats date-only strings without shifting the day', () => {
    expect(formatDate('2026-12-09')).toBe('9 Dec 2026');
    expect(formatDate('2026-01-01')).toBe('1 Jan 2026');
  });
  it('formats ISO timestamps and tolerates junk', () => {
    expect(formatDate('2026-12-09T10:00:00')).toBe('9 Dec 2026');
    expect(formatDate('2026-12-09T00:00:00.000Z')).toBe('9 Dec 2026');
    expect(formatDate('soon')).toBe('soon');
    expect(formatDate(undefined)).toBe('');
  });
  it('formats paise as rupees', () => {
    expect(formatRupees(12345)).toBe('₹123.45');
    expect(formatRupees(0)).toBe('₹0.00');
  });
});
