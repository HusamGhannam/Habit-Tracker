import { z } from 'zod';

const apiEnvironment = z.object({
    VITE_API_BASE_URL: z.literal('/api/v1').default('/api/v1'),
    VITE_API_TIMEOUT_MS: z
        .string()
        .regex(/^\d+$/)
        .transform(Number)
        .pipe(z.number().int().min(1).max(60_000))
        .default(15_000),
});

export function readEnvironment(values: Record<string, unknown>) {
    const result = apiEnvironment.safeParse(values);
    if (!result.success) {
        const fields = result.error.issues.map((issue) => issue.path.join('.'));
        throw new Error(
            `Invalid frontend environment settings: ${fields.join(', ')}`,
        );
    }

    return {
        apiBaseUrl: result.data.VITE_API_BASE_URL,
        apiTimeoutMs: result.data.VITE_API_TIMEOUT_MS,
    };
}
