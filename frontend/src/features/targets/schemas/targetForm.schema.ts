import type { FieldErrors, Resolver } from 'react-hook-form';
import { z } from 'zod';
import type {
    PendingTargetPayload,
    TrackingFrequency,
} from '@/features/habits/types/habit.types';
import { validateTargetAmountString } from '@/lib/measurement/units';

export interface ChangeTargetFormValues {
    amount: string;
    period: TrackingFrequency;
}

const targetBaseSchema = z.object({
    amount: z.string(),
    period: z.enum(['daily', 'weekly', 'monthly']),
});

export function createChangeTargetResolver(
    allowsDecimal: boolean,
): Resolver<ChangeTargetFormValues> {
    const schema = targetBaseSchema.superRefine((data, ctx) => {
        const result = validateTargetAmountString(data.amount, allowsDecimal);
        if (!result.ok) {
            ctx.addIssue({
                code: 'custom',
                path: ['amount'],
                message: result.message,
            });
        }
    });

    return async (values) => {
        const parsed = schema.safeParse(values);
        if (parsed.success) {
            return {
                values,
                errors: {},
            };
        }

        const fieldErrors: FieldErrors<ChangeTargetFormValues> = {};
        for (const issue of parsed.error.issues) {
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

export function buildPendingTargetPayload(
    values: ChangeTargetFormValues,
    allowsDecimal: boolean,
    version: number,
): PendingTargetPayload {
    const check = validateTargetAmountString(values.amount, allowsDecimal);
    return {
        amount: check.ok ? check.normalized : values.amount.trim(),
        period: values.period,
        version,
    };
}
