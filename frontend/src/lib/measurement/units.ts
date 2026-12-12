export type MeasurementCategoryId =
    | 'general'
    | 'learning'
    | 'physical'
    | 'time'
    | 'distance'
    | 'volume'
    | 'weight';

export interface PredefinedMeasurementUnit {
    value: string;
    label: string;
    shortLabel: string;
    category: MeasurementCategoryId;
    categoryLabel: string;
    allowsDecimal: boolean;
    exampleAmount: string;
}

export const MEASUREMENT_CATEGORIES: readonly {
    id: MeasurementCategoryId;
    label: string;
}[] = [
    { id: 'general', label: 'General' },
    { id: 'learning', label: 'Learning' },
    { id: 'physical', label: 'Physical activity' },
    { id: 'time', label: 'Time' },
    { id: 'distance', label: 'Distance' },
    { id: 'volume', label: 'Volume' },
    { id: 'weight', label: 'Weight' },
] as const;

/**
 * Authoritative predefined measurement units matching
 * App\Domain\Measurement\MeasurementRules.
 */
export const PREDEFINED_MEASUREMENT_UNITS: readonly PredefinedMeasurementUnit[] =
    [
        {
            value: 'times',
            label: 'Times',
            shortLabel: 'times',
            category: 'general',
            categoryLabel: 'General',
            allowsDecimal: false,
            exampleAmount: '1',
        },
        {
            value: 'sessions',
            label: 'Sessions',
            shortLabel: 'sessions',
            category: 'general',
            categoryLabel: 'General',
            allowsDecimal: false,
            exampleAmount: '4',
        },
        {
            value: 'pages',
            label: 'Pages',
            shortLabel: 'pages',
            category: 'learning',
            categoryLabel: 'Learning',
            allowsDecimal: false,
            exampleAmount: '10',
        },
        {
            value: 'books',
            label: 'Books',
            shortLabel: 'books',
            category: 'learning',
            categoryLabel: 'Learning',
            allowsDecimal: false,
            exampleAmount: '2',
        },
        {
            value: 'words',
            label: 'Words',
            shortLabel: 'words',
            category: 'learning',
            categoryLabel: 'Learning',
            allowsDecimal: false,
            exampleAmount: '300',
        },
        {
            value: 'repetitions',
            label: 'Repetitions',
            shortLabel: 'reps',
            category: 'physical',
            categoryLabel: 'Physical activity',
            allowsDecimal: false,
            exampleAmount: '25',
        },
        {
            value: 'steps',
            label: 'Steps',
            shortLabel: 'steps',
            category: 'physical',
            categoryLabel: 'Physical activity',
            allowsDecimal: false,
            exampleAmount: '8000',
        },
        {
            value: 'minutes',
            label: 'Minutes',
            shortLabel: 'minutes',
            category: 'time',
            categoryLabel: 'Time',
            allowsDecimal: true,
            exampleAmount: '20',
        },
        {
            value: 'hours',
            label: 'Hours',
            shortLabel: 'hours',
            category: 'time',
            categoryLabel: 'Time',
            allowsDecimal: true,
            exampleAmount: '1.5',
        },
        {
            value: 'meters',
            label: 'Meters',
            shortLabel: 'meters',
            category: 'distance',
            categoryLabel: 'Distance',
            allowsDecimal: true,
            exampleAmount: '500',
        },
        {
            value: 'km',
            label: 'Kilometers (km)',
            shortLabel: 'km',
            category: 'distance',
            categoryLabel: 'Distance',
            allowsDecimal: true,
            exampleAmount: '5',
        },
        {
            value: 'ml',
            label: 'Milliliters (mL)',
            shortLabel: 'mL',
            category: 'volume',
            categoryLabel: 'Volume',
            allowsDecimal: true,
            exampleAmount: '500',
        },
        {
            value: 'liters',
            label: 'Liters',
            shortLabel: 'liters',
            category: 'volume',
            categoryLabel: 'Volume',
            allowsDecimal: true,
            exampleAmount: '2',
        },
        {
            value: 'grams',
            label: 'Grams',
            shortLabel: 'grams',
            category: 'weight',
            categoryLabel: 'Weight',
            allowsDecimal: true,
            exampleAmount: '100',
        },
        {
            value: 'kg',
            label: 'Kilograms (kg)',
            shortLabel: 'kg',
            category: 'weight',
            categoryLabel: 'Weight',
            allowsDecimal: true,
            exampleAmount: '2.5',
        },
    ] as const;

export const MAX_UNIT_LENGTH = 50;
export const MAX_HABIT_NAME_LENGTH = 100;
export const MAX_DECIMAL_PLACES = 3;
export const MAX_AMOUNT_INTEGER_DIGITS = 9;
export const MAX_TARGET_AMOUNT_DISPLAY = '999,999,999.999';

const API_AMOUNT_PATTERN = /^(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,3})?$/;

export function findPredefinedUnit(
    unit: string,
): PredefinedMeasurementUnit | undefined {
    const normalized = unit.trim().toLowerCase();
    return PREDEFINED_MEASUREMENT_UNITS.find(
        (candidate) => candidate.value === normalized,
    );
}

/**
 * Normalizes a single mobile locale decimal comma ("1,5" -> "1.5") without
 * stripping invalid multiple separators or scientific notation, and without
 * converting to a JavaScript floating-point number.
 */
export function normalizeDecimalInputString(raw: string): string {
    const trimmed = raw.trim();
    if (!trimmed.includes('.') && /^[^,]*,[^,]*$/.test(trimmed)) {
        return trimmed.replace(',', '.');
    }
    return trimmed;
}

export type AmountValidationResult =
    { ok: true; normalized: string } | { ok: false; message: string };

export function validateTargetAmountString(
    rawInput: string,
    allowsDecimal: boolean,
): AmountValidationResult {
    const trimmed = rawInput.trim();
    if (trimmed.length === 0) {
        return { ok: false, message: 'Enter a target amount.' };
    }

    if (/[eE]/.test(trimmed)) {
        return {
            ok: false,
            message: 'Enter a plain number without scientific notation.',
        };
    }

    if (trimmed.startsWith('-')) {
        return {
            ok: false,
            message: 'Enter an amount greater than zero.',
        };
    }

    if (trimmed.startsWith('+')) {
        return {
            ok: false,
            message: 'Enter digits without a plus sign.',
        };
    }

    const candidate = normalizeDecimalInputString(trimmed);

    if (!/^[0-9]+(?:\.[0-9]*)?$/.test(candidate)) {
        return {
            ok: false,
            message: 'Enter a valid numeric amount.',
        };
    }

    if (candidate.endsWith('.')) {
        return {
            ok: false,
            message: 'Finish entering the decimal number.',
        };
    }

    const [wholePart = '', fractionPart = ''] = candidate.split('.');

    if (!allowsDecimal && candidate.includes('.')) {
        return {
            ok: false,
            message: 'This measurement unit requires a whole number.',
        };
    }

    if (fractionPart.length > MAX_DECIMAL_PLACES) {
        return {
            ok: false,
            message: 'Use no more than three decimal places.',
        };
    }

    if (wholePart.length > 1 && wholePart.startsWith('0')) {
        return {
            ok: false,
            message: 'Remove extra leading zeros.',
        };
    }

    if (wholePart.length > MAX_AMOUNT_INTEGER_DIGITS) {
        return {
            ok: false,
            message: `Enter an amount up to ${MAX_TARGET_AMOUNT_DISPLAY}.`,
        };
    }

    if (!API_AMOUNT_PATTERN.test(candidate)) {
        return {
            ok: false,
            message: 'Enter a valid numeric amount.',
        };
    }

    const paddedFraction = fractionPart.padEnd(MAX_DECIMAL_PLACES, '0');
    const scaled = BigInt(`${wholePart}${paddedFraction}`);
    if (scaled <= 0n) {
        return {
            ok: false,
            message: 'Enter an amount greater than zero.',
        };
    }

    return { ok: true, normalized: candidate };
}

export function formatTargetPeriodAdverb(
    period: 'daily' | 'weekly' | 'monthly',
): string {
    switch (period) {
        case 'daily':
            return 'every day';
        case 'weekly':
            return 'every week';
        case 'monthly':
            return 'every month';
    }
}

const DECIMAL_SCALE = 1000n;
const MAX_SCALED_AMOUNT = 999_999_999_999n;

/**
 * Parses a non-negative decimal string ("0", "1.25", "10.000") into a BigInt
 * scaled by 10^3 without touching JavaScript floating-point numbers.
 */
export function parseNonNegativeDecimalToScaled(raw: string): bigint | null {
    const candidate = normalizeDecimalInputString(raw);
    if (!/^(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,3})?$/.test(candidate)) {
        return null;
    }
    const [whole = '0', fraction = ''] = candidate.split('.');
    const padded = fraction.padEnd(MAX_DECIMAL_PLACES, '0');
    return BigInt(`${whole}${padded}`);
}

/**
 * Formats a scaled BigInt back to a trimmed decimal string ("10.000" -> "10",
 * "1.500" -> "1.5", "0.250" -> "0.25").
 */
export function formatScaledDecimal(scaled: bigint): string {
    const negative = scaled < 0n;
    const abs = negative ? -scaled : scaled;
    const whole = abs / DECIMAL_SCALE;
    const frac = (abs % DECIMAL_SCALE)
        .toString()
        .padStart(MAX_DECIMAL_PLACES, '0')
        .replace(/0+$/, '');
    const sign = negative ? '-' : '';
    return frac.length > 0 ? `${sign}${whole}.${frac}` : `${sign}${whole}`;
}

export function addDecimalStrings(a: string, b: string): string {
    const left = parseNonNegativeDecimalToScaled(a);
    const right = parseNonNegativeDecimalToScaled(b);
    if (left === null || right === null) return a;
    return formatScaledDecimal(left + right);
}

export function subtractDecimalStringsNonNegative(
    a: string,
    b: string,
): string {
    const left = parseNonNegativeDecimalToScaled(a);
    const right = parseNonNegativeDecimalToScaled(b);
    if (left === null || right === null) return a;
    const diff = left - right;
    return formatScaledDecimal(diff > 0n ? diff : 0n);
}

export function compareDecimalStrings(a: string, b: string): -1 | 0 | 1 | null {
    const left = parseNonNegativeDecimalToScaled(a);
    const right = parseNonNegativeDecimalToScaled(b);
    if (left === null || right === null) return null;
    if (left < right) return -1;
    if (left > right) return 1;
    return 0;
}

/**
 * Returns true strictly when individual amount > 5 * applicableTarget using
 * exact integer arithmetic. Exactly 5x returns false.
 */
export function exceedsFiveTimesTarget(
    amountStr: string,
    targetAmountStr: string,
): boolean {
    const amount = parseNonNegativeDecimalToScaled(amountStr);
    const target = parseNonNegativeDecimalToScaled(targetAmountStr);
    if (amount === null || target === null || amount <= 0n || target <= 0n) {
        return false;
    }
    return amount > target * 5n;
}

export function getDefaultStepAmount(
    unit: string,
    allowsDecimal: boolean,
): string {
    if (!allowsDecimal) {
        return '1';
    }
    const normalized = unit.trim().toLowerCase();
    if (
        normalized === 'hours' ||
        normalized === 'km' ||
        normalized === 'kg' ||
        normalized === 'liters'
    ) {
        return '0.5';
    }
    return '1';
}

export function canStepDecimalAmount(
    currentRaw: string,
    direction: 1 | -1,
    unit: string,
    allowsDecimal: boolean,
): boolean {
    const stepStr = getDefaultStepAmount(unit, allowsDecimal);
    const step = parseNonNegativeDecimalToScaled(stepStr) ?? 1000n;
    const current = parseNonNegativeDecimalToScaled(currentRaw);

    if (direction === 1) {
        if (current === null) {
            return true;
        }
        return current + step <= MAX_SCALED_AMOUNT;
    }

    if (current === null || current <= step) {
        return false;
    }
    return true;
}

export function stepDecimalAmount(
    currentRaw: string,
    direction: 1 | -1,
    unit: string,
    allowsDecimal: boolean,
): string {
    const stepStr = getDefaultStepAmount(unit, allowsDecimal);
    const step = parseNonNegativeDecimalToScaled(stepStr) ?? 1000n;
    const current = parseNonNegativeDecimalToScaled(currentRaw);

    if (direction === 1) {
        if (current === null || current === 0n) {
            return stepStr;
        }
        const next = current + step;
        return next <= MAX_SCALED_AMOUNT
            ? formatScaledDecimal(next)
            : formatScaledDecimal(MAX_SCALED_AMOUNT);
    }

    if (current === null || current <= step) {
        return current !== null && current > 0n
            ? formatScaledDecimal(current)
            : stepStr;
    }

    return formatScaledDecimal(current - step);
}

/**
 * Generates unit-appropriate preset amounts while respecting integer-only
 * precision constraints. Never returns duplicate or fractional presets for
 * integer-only units.
 */
export function getAmountShortcuts(
    unit: string,
    allowsDecimal: boolean,
    targetAmount?: string | null,
): string[] {
    const normalized = unit.trim().toLowerCase();
    let base: string[];

    if (!allowsDecimal) {
        switch (normalized) {
            case 'pages':
                base = ['5', '10', '20', '30'];
                break;
            case 'words':
                base = ['100', '250', '500', '1000'];
                break;
            case 'steps':
                base = ['1000', '2500', '5000', '10000'];
                break;
            case 'repetitions':
                base = ['10', '20', '30', '50'];
                break;
            case 'minutes':
                base = ['5', '10', '15', '30'];
                break;
            case 'times':
            case 'sessions':
            case 'books':
                base = ['1', '2', '3', '5'];
                break;
            default: {
                const parsedTarget = targetAmount
                    ? parseNonNegativeDecimalToScaled(targetAmount)
                    : null;
                if (parsedTarget && parsedTarget >= 100_000n) {
                    base = ['10', '25', '50', '100'];
                } else {
                    base = ['1', '2', '5', '10'];
                }
            }
        }
    } else {
        switch (normalized) {
            case 'hours':
                base = ['0.25', '0.5', '1', '2'];
                break;
            case 'liters':
                base = ['0.25', '0.5', '1', '1.5'];
                break;
            case 'km':
            case 'kg':
                base = ['0.5', '1', '2.5', '5'];
                break;
            case 'minutes':
                base = ['5', '10', '15', '30'];
                break;
            case 'ml':
            case 'grams':
            case 'meters':
                base = ['100', '250', '500', '1000'];
                break;
            default:
                base = ['0.5', '1', '2', '5'];
        }
    }

    const valid = base.filter((preset) => {
        const res = validateTargetAmountString(preset, allowsDecimal);
        return res.ok;
    });

    return Array.from(new Set(valid));
}
