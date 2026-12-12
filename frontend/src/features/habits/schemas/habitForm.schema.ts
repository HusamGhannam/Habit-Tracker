import type { FieldErrors, Resolver } from 'react-hook-form';
import { z } from 'zod';
import type {
    CreateHabitPayload,
    Habit,
    TrackingFrequency,
    UpdateHabitPayload,
} from '@/features/habits/types/habit.types';
import { HABIT_PALETTE } from '@/lib/color/habit-color';
import { isValidHexColor } from '@/components/habits/HabitColorPicker';
import {
    findPredefinedUnit,
    MAX_HABIT_NAME_LENGTH,
    MAX_UNIT_LENGTH,
    validateTargetAmountString,
} from '@/lib/measurement/units';

export const DEFAULT_HABIT_COLOR = HABIT_PALETTE[0]?.hex ?? '#2563EB';
export const DEFAULT_HABIT_ICON = 'book-open';

export type UnitSelectionMode = 'predefined' | 'custom';

export interface HabitFormValues {
    name: string;
    description: string;
    motivation: string;
    unitMode: UnitSelectionMode;
    unit: string;
    allows_decimal: boolean;
    targetAmount: string;
    targetPeriod: TrackingFrequency;
    color: string;
    icon: string;
}

const baseFieldsSchema = z.object({
    name: z
        .string()
        .transform((value) => value.trim())
        .refine((value) => value.length >= 1, {
            message: 'Enter a habit name.',
        })
        .refine((value) => value.length <= MAX_HABIT_NAME_LENGTH, {
            message: `Keep the habit name within ${MAX_HABIT_NAME_LENGTH} characters.`,
        }),
    description: z.string(),
    motivation: z.string(),
    unitMode: z.enum(['predefined', 'custom']),
    unit: z
        .string()
        .transform((value) => value.trim())
        .refine((value) => value.length >= 1, {
            message: 'Select or enter a measurement unit.',
        })
        .refine((value) => value.length <= MAX_UNIT_LENGTH, {
            message: `Keep the unit within ${MAX_UNIT_LENGTH} characters.`,
        }),
    allows_decimal: z.boolean(),
    targetAmount: z.string(),
    targetPeriod: z.enum(['daily', 'weekly', 'monthly']),
    color: z
        .string()
        .transform((value) => value.trim())
        .refine((value) => isValidHexColor(value), {
            message: 'Choose a valid 6-digit hex color.',
        }),
    icon: z.string().max(50, {
        message: 'Icon identifier must be 50 characters or fewer.',
    }),
});

function validateMeasurementPrecision(
    data: Pick<HabitFormValues, 'unitMode' | 'unit' | 'allows_decimal'>,
    ctx: z.RefinementCtx,
) {
    const predefined = findPredefinedUnit(data.unit);
    if (data.unitMode === 'predefined' && !predefined) {
        ctx.addIssue({
            code: 'custom',
            path: ['unit'],
            message: 'Select a measurement unit from the list.',
        });
        return;
    }

    if (predefined && predefined.allowsDecimal !== data.allows_decimal) {
        ctx.addIssue({
            code: 'custom',
            path: ['allows_decimal'],
            message: 'Use the precision defined for this measurement unit.',
        });
    }
}

export const createHabitFormSchema = baseFieldsSchema.superRefine(
    (data, ctx) => {
        validateMeasurementPrecision(data, ctx);

        const predefined = findPredefinedUnit(data.unit);
        const effectiveAllowsDecimal = predefined
            ? predefined.allowsDecimal
            : data.allows_decimal;

        const amountCheck = validateTargetAmountString(
            data.targetAmount,
            effectiveAllowsDecimal,
        );
        if (!amountCheck.ok) {
            ctx.addIssue({
                code: 'custom',
                path: ['targetAmount'],
                message: amountCheck.message,
            });
        }
    },
);

export const editHabitFormSchema = baseFieldsSchema.superRefine((data, ctx) => {
    validateMeasurementPrecision(data, ctx);
});

export function createHabitFormResolver(
    mode: 'create' | 'edit',
): Resolver<HabitFormValues> {
    const schema =
        mode === 'create' ? createHabitFormSchema : editHabitFormSchema;

    return async (values) => {
        const result = schema.safeParse(values);
        if (result.success) {
            return {
                values: values,
                errors: {},
            };
        }

        const fieldErrors: FieldErrors<HabitFormValues> = {};
        for (const issue of result.error.issues) {
            const key = issue.path[0];
            if (typeof key === 'string' && !(key in fieldErrors)) {
                (fieldErrors as Record<string, unknown>)[key] = {
                    type: issue.code,
                    message: issue.message,
                };
            }
        }

        return {
            values: {},
            errors: fieldErrors,
        };
    };
}

export function getCreateHabitDefaults(): HabitFormValues {
    return {
        name: '',
        description: '',
        motivation: '',
        unitMode: 'predefined',
        unit: '',
        allows_decimal: false,
        targetAmount: '',
        targetPeriod: 'daily',
        color: DEFAULT_HABIT_COLOR,
        icon: DEFAULT_HABIT_ICON,
    };
}

export function habitToFormValues(habit: Habit): HabitFormValues {
    const predefined = findPredefinedUnit(habit.unit);
    return {
        name: habit.name,
        description: habit.description ?? '',
        motivation: habit.motivation ?? '',
        unitMode: predefined ? 'predefined' : 'custom',
        unit: predefined ? predefined.value : habit.unit,
        allows_decimal: predefined
            ? predefined.allowsDecimal
            : habit.allows_decimal,
        targetAmount: habit.current_target.amount,
        targetPeriod: habit.current_target.period,
        color: habit.color.toUpperCase(),
        icon: habit.icon || DEFAULT_HABIT_ICON,
    };
}

function toNullableText(value: string): string | null {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
}

export function buildCreateHabitPayload(
    values: HabitFormValues,
): CreateHabitPayload {
    const predefined = findPredefinedUnit(values.unit);
    const canonicalUnit = predefined ? predefined.value : values.unit.trim();
    const allowsDecimal = predefined
        ? predefined.allowsDecimal
        : values.allows_decimal;

    const amountCheck = validateTargetAmountString(
        values.targetAmount,
        allowsDecimal,
    );
    const normalizedAmount = amountCheck.ok
        ? amountCheck.normalized
        : values.targetAmount.trim();

    return {
        name: values.name.trim(),
        description: toNullableText(values.description),
        motivation: toNullableText(values.motivation),
        unit: canonicalUnit,
        allows_decimal: allowsDecimal,
        icon: values.icon.trim(),
        color: values.color.trim().toUpperCase(),
        target: {
            amount: normalizedAmount,
            period: values.targetPeriod,
        },
    };
}

export function buildUpdateHabitPayload(
    values: HabitFormValues,
    original: Habit,
): UpdateHabitPayload {
    const payload: UpdateHabitPayload = {
        version: original.version,
    };

    const nextName = values.name.trim();
    if (nextName !== original.name) {
        payload.name = nextName;
    }

    const nextDescription = toNullableText(values.description);
    if (nextDescription !== original.description) {
        payload.description = nextDescription;
    }

    const nextMotivation = toNullableText(values.motivation);
    if (nextMotivation !== original.motivation) {
        payload.motivation = nextMotivation;
    }

    const nextColor = values.color.trim().toUpperCase();
    if (nextColor !== original.color.toUpperCase()) {
        payload.color = nextColor;
    }

    const nextIcon = values.icon.trim();
    if (nextIcon !== original.icon) {
        payload.icon = nextIcon;
    }

    if (!original.unit_locked) {
        const predefined = findPredefinedUnit(values.unit);
        const canonicalUnit = predefined
            ? predefined.value
            : values.unit.trim();
        const allowsDecimal = predefined
            ? predefined.allowsDecimal
            : values.allows_decimal;

        if (
            canonicalUnit !== original.unit ||
            allowsDecimal !== original.allows_decimal
        ) {
            payload.unit = canonicalUnit;
            payload.allows_decimal = allowsDecimal;
        }
    }

    return payload;
}

export function mapApiFieldToFormField(
    apiField: string,
): keyof HabitFormValues | null {
    switch (apiField) {
        case 'name':
            return 'name';
        case 'description':
            return 'description';
        case 'motivation':
            return 'motivation';
        case 'unit':
            return 'unit';
        case 'allows_decimal':
            return 'allows_decimal';
        case 'color':
            return 'color';
        case 'icon':
            return 'icon';
        case 'target.amount':
        case 'amount':
            return 'targetAmount';
        case 'target.period':
        case 'period':
            return 'targetPeriod';
        default:
            return null;
    }
}
