import { describe, expect, it } from 'vitest';
import {
    buildCreateHabitPayload,
    buildUpdateHabitPayload,
    habitToFormValues,
} from '@/features/habits/schemas/habitForm.schema';
import type { Habit } from '@/features/habits/types/habit.types';
import {
    addDecimalStrings,
    canStepDecimalAmount,
    exceedsFiveTimesTarget,
    findPredefinedUnit,
    getAmountShortcuts,
    normalizeDecimalInputString,
    stepDecimalAmount,
    subtractDecimalStringsNonNegative,
    validateTargetAmountString,
} from '@/lib/measurement/units';

describe('measurement precision and habit payload helpers', () => {
    it('maps backend predefined unit identifiers to exact precision rules', () => {
        expect(findPredefinedUnit('pages')?.allowsDecimal).toBe(false);
        expect(findPredefinedUnit('sessions')?.allowsDecimal).toBe(false);
        expect(findPredefinedUnit('hours')?.allowsDecimal).toBe(true);
        expect(findPredefinedUnit('ml')?.allowsDecimal).toBe(true);
        expect(findPredefinedUnit('chapters')).toBeUndefined();
    });

    it('enforces whole-number and 3-decimal string validation without float rounding', () => {
        expect(validateTargetAmountString('10', false)).toEqual({
            ok: true,
            normalized: '10',
        });
        expect(validateTargetAmountString('2.5', false)).toEqual({
            ok: false,
            message: 'This measurement unit requires a whole number.',
        });
        expect(validateTargetAmountString('1,5', true)).toEqual({
            ok: true,
            normalized: '1.5',
        });
        expect(validateTargetAmountString('1.2345', true)).toEqual({
            ok: false,
            message: 'Use no more than three decimal places.',
        });
        expect(validateTargetAmountString('0', true)).toEqual({
            ok: false,
            message: 'Enter an amount greater than zero.',
        });
        expect(validateTargetAmountString('1e3', true)).toEqual({
            ok: false,
            message: 'Enter a plain number without scientific notation.',
        });
        expect(validateTargetAmountString('999999999.999', true)).toEqual({
            ok: true,
            normalized: '999999999.999',
        });
        expect(validateTargetAmountString('1000000000', true).ok).toBe(false);
        expect(normalizeDecimalInputString('2,25')).toBe('2.25');
    });

    it('builds create payload cleanly and omits locked or read-only fields on update', () => {
        const createPayload = buildCreateHabitPayload({
            name: '  Study TypeScript  ',
            description: '  ',
            motivation: 'Build reliable software',
            unitMode: 'predefined',
            unit: 'hours',
            allows_decimal: false, // overridden by predefined unit rule
            targetAmount: '1,50',
            targetPeriod: 'weekly',
            color: '#2563eb',
            icon: 'code',
        });

        expect(createPayload).toEqual({
            name: 'Study TypeScript',
            description: null,
            motivation: 'Build reliable software',
            unit: 'hours',
            allows_decimal: true,
            icon: 'code',
            color: '#2563EB',
            target: {
                amount: '1.50',
                period: 'weekly',
            },
        });

        const lockedHabit: Habit = {
            id: 1,
            name: 'Read books',
            description: null,
            motivation: 'Stay curious',
            unit: 'pages',
            allows_decimal: false,
            icon: 'book-open',
            color: '#2563EB',
            unit_locked: true,
            status: 'active',
            display_order: 0,
            version: 4,
            current_target: {
                id: 10,
                amount: '10',
                period: 'daily',
                effective_from: '2026-11-01T00:00:00Z',
                effective_until: null,
            },
            pending_target: null,
        };

        const values = habitToFormValues(lockedHabit);
        values.name = 'Read non-fiction';
        values.unit = 'hours';
        values.allows_decimal = true;

        const updatePayload = buildUpdateHabitPayload(values, lockedHabit);
        expect(updatePayload).toEqual({
            version: 4,
            name: 'Read non-fiction',
        });
        expect('unit' in updatePayload).toBe(false);
        expect('allows_decimal' in updatePayload).toBe(false);
        expect('target' in updatePayload).toBe(false);
    });

    it('performs exact BigInt-scaled arithmetic, strict >5x threshold, and precision-safe shortcuts', () => {
        expect(addDecimalStrings('0.1', '0.2')).toBe('0.3');
        expect(subtractDecimalStringsNonNegative('2.0', '1.4')).toBe('0.6');
        expect(subtractDecimalStringsNonNegative('1.0', '2.5')).toBe('0');

        // Exact 5x is NOT unusual; strictly > 5x triggers confirmation
        expect(exceedsFiveTimesTarget('50', '10')).toBe(false);
        expect(exceedsFiveTimesTarget('50.000', '10')).toBe(false);
        expect(exceedsFiveTimesTarget('50.001', '10')).toBe(true);
        expect(exceedsFiveTimesTarget('7.5', '1.5')).toBe(false);
        expect(exceedsFiveTimesTarget('7.501', '1.5')).toBe(true);

        // Steppers never round manual decimals or step to zero/negative
        expect(stepDecimalAmount('1.25', 1, 'hours', true)).toBe('1.75');
        expect(stepDecimalAmount('1.25', -1, 'hours', true)).toBe('0.75');
        expect(canStepDecimalAmount('1', -1, 'pages', false)).toBe(false);
        expect(canStepDecimalAmount('2', -1, 'pages', false)).toBe(true);

        // Integer-only units never emit decimal presets
        const pagesPresets = getAmountShortcuts('pages', false, '10');
        expect(pagesPresets.every((value) => !value.includes('.'))).toBe(true);
    });
});
