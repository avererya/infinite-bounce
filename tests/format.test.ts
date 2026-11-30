import { describe, expect, it } from 'vitest';
import { formatDuration, formatMoney, formatNumber } from '../src/core/format';

describe('formatNumber', () => {
  it('formats small numbers', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(1)).toBe('1');
    expect(formatNumber(1.5)).toBe('1.5');
    expect(formatNumber(12.34)).toBe('12.3');
    expect(formatNumber(999)).toBe('999');
  });
  it('uses K M B T and beyond', () => {
    expect(formatNumber(1000)).toBe('1K');
    expect(formatNumber(1234)).toBe('1.23K');
    expect(formatNumber(12_345)).toBe('12.35K');
    expect(formatNumber(2_500_000)).toBe('2.5M');
    expect(formatNumber(3.2e9)).toBe('3.2B');
    expect(formatNumber(4.56e12)).toBe('4.56T');
    expect(formatNumber(7e15)).toBe('7Qa');
    expect(formatNumber(1e18)).toBe('1Qi');
    expect(formatNumber(1e21)).toBe('1Sx');
  });
  it('handles rounding at the boundary', () => {
    expect(formatNumber(999_999)).toBe('1M');
    expect(formatNumber(999_999_999)).toBe('1B');
  });
  it('falls back to scientific past the last suffix', () => {
    expect(formatNumber(1e70)).toMatch(/^1\.00e70$/);
    expect(formatNumber(1e40)).toBe('10Dd');
  });
  it('handles negatives and non-finite values', () => {
    expect(formatNumber(-1500)).toBe('-1.5K');
    expect(formatNumber(Infinity)).toBe('∞');
    expect(formatNumber(NaN)).toBe('0');
  });
  it('formats money and durations', () => {
    expect(formatMoney(1500)).toBe('$1.5K');
    expect(formatDuration(59)).toBe('59s');
    expect(formatDuration(125)).toBe('2m 5s');
    expect(formatDuration(4 * 3600)).toBe('4h 0m');
    expect(formatDuration(-5)).toBe('0s');
  });
});
