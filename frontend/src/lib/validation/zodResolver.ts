import type { FieldErrors, FieldValues, Resolver } from 'react-hook-form';
import type { z } from 'zod';

export function createZodResolver<TValues extends FieldValues>(
    schema: z.ZodType<TValues>,
): Resolver<TValues> {
    return async (values) => {
        const parsed = schema.safeParse(values);
        if (parsed.success) {
            return {
                values: parsed.data,
                errors: {},
            };
        }

        const errors: Record<string, { type: string; message: string }> = {};
        for (const issue of parsed.error.issues) {
            const pathKey = issue.path.join('.');
            if (pathKey && !errors[pathKey]) {
                errors[pathKey] = {
                    type: issue.code,
                    message: issue.message,
                };
            }
        }

        return {
            values: {},
            errors: errors as FieldErrors<TValues>,
        };
    };
}
