import { describe, expect, it } from 'vitest';
import { formatDecimalString, formatPercentage } from '@/lib/format/numbers';

describe('numeric and percentage formatting', () => {
    it('trims unnecessary trailing decimal zeros without altering exact value', () => {
        expect(formatDecimalString('10.000')).toBe('10');
        expect(formatDecimalString('2.500')).toBe('2.5');
        expect(formatDecimalString('1250.125')).toBe('1,250.125');
        expect(formatDecimalString('0')).toBe('0');
    });

    it('never rounds incomplete percentages up to 100%', () => {
        expect(formatPercentage(99.9)).toBe('99.9%');
        expect(formatPercentage(99.999)).toBe('99.9%');
        expect(formatPercentage(99.6)).toBe('99.9%');
        expect(formatPercentage(100)).toBe('100%');
        expect(formatPercentage(133.33)).toBe('133%');
    });
});
