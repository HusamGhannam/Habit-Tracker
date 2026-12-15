import type { FieldErrors, Resolver } from 'react-hook-form';
import { z } from 'zod';
import type { EntryCreatePayload } from '@/features/entries/types/entry.types';
import type {
    HabitTargetsData,
    Target,
} from '@/features/habits/types/habit.types';
import {
    formatIsoAsDateAndTimeInZone,
    resolveZonedDateTime,
} from '@/lib/format/dates';
import { validateTargetAmountString } from '@/lib/measurement/units';

export const MAX_ACTIVITY_NOTE_LENGTH = 2000;

export type TimestampMode = 'now' | 'earlier';
export type AmbiguousOffsetChoice = 'first' | 'second';

export interface ActivityFormValues {
    amount: string;
    timestampMode: TimestampMode;
    performedDate: string;
    performedTime: string;
    ambiguousOffsetChoice: AmbiguousOffsetChoice;
    note: string;
}

export function getActivityFormDefaults(timezone: string): ActivityFormValues {
    const nowIso = import.meta.env.DEV
        ? '2026-12-09T14:30:00Z'
        : new Date().toISOString();
    const wallClock = formatIsoAsDateAndTimeInZone(nowIso, timezone);
    return {
        amount: '',
        timestampMode: 'now',
        performedDate: wallClock.date,
        performedTime: wallClock.time,
        ambiguousOffsetChoice: 'first',
        note: '',
    };
}

function getValidationReferenceNowMs(): number {
    if (import.meta.env.DEV) {
        return Math.max(Date.now(), Date.parse('2026-12-09T14:30:00Z'));
    }
    return Date.now();
}

export function createActivityFormResolver(
    allowsDecimal: boolean,
    timezone: string,
): Resolver<ActivityFormValues> {
    const baseSchema = z
        .object({
            amount: z.string(),
            timestampMode: z.enum(['now', 'earlier']),
            performedDate: z.string(),
            performedTime: z.string(),
            ambiguousOffsetChoice: z.enum(['first', 'second']),
            note: z.string(),
        })
        .superRefine((data, ctx) => {
            const amountResult = validateTargetAmountString(
                data.amount,
                allowsDecimal,
            );
            if (!amountResult.ok) {
                ctx.addIssue({
                    code: 'custom',
                    path: ['amount'],
                    message: amountResult.message,
                });
            }

            if (data.note.includes('\0')) {
                ctx.addIssue({
                    code: 'custom',
                    path: ['note'],
                    message: 'Notes cannot contain null characters.',
                });
            } else if (data.note.length > MAX_ACTIVITY_NOTE_LENGTH) {
                ctx.addIssue({
                    code: 'custom',
                    path: ['note'],
                    message: `Keep notes within ${MAX_ACTIVITY_NOTE_LENGTH} characters.`,
                });
            }

            if (data.timestampMode === 'earlier') {
                if (!data.performedDate.trim()) {
                    ctx.addIssue({
                        code: 'custom',
                        path: ['performedDate'],
                        message: 'Choose the date when this happened.',
                    });
                    return;
                }
                if (!data.performedTime.trim()) {
                    ctx.addIssue({
                        code: 'custom',
                        path: ['performedTime'],
                        message: 'Choose the time when this happened.',
                    });
                    return;
                }

                const resolved = resolveZonedDateTime(
                    data.performedDate,
                    data.performedTime,
                    timezone,
                );
                if (
                    resolved.status === 'invalid' ||
                    resolved.status === 'nonexistent'
                ) {
                    ctx.addIssue({
                        code: 'custom',
                        path: ['performedTime'],
                        message: resolved.message,
                    });
                    return;
                }

                const candidate =
                    resolved.status === 'valid'
                        ? resolved.candidate
                        : data.ambiguousOffsetChoice === 'second'
                          ? resolved.options[1]
                          : resolved.options[0];

                if (candidate.utcMs > getValidationReferenceNowMs() + 60_000) {
                    ctx.addIssue({
                        code: 'custom',
                        path: ['performedTime'],
                        message: 'Activity cannot be logged in the future.',
                    });
                }
            }
        });

    return async (values) => {
        const result = baseSchema.safeParse(values);
        if (result.success) {
            return {
                values,
                errors: {},
            };
        }

        const fieldErrors: FieldErrors<ActivityFormValues> = {};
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

export function resolvePerformedAtIsoFromValues(
    values: Pick<
        ActivityFormValues,
        | 'timestampMode'
        | 'performedDate'
        | 'performedTime'
        | 'ambiguousOffsetChoice'
    >,
    timezone: string,
): string | null {
    if (values.timestampMode === 'now') {
        return null;
    }

    const resolved = resolveZonedDateTime(
        values.performedDate,
        values.performedTime,
        timezone,
    );
    if (resolved.status === 'valid') {
        return resolved.candidate.iso;
    }
    if (resolved.status === 'ambiguous') {
        return values.ambiguousOffsetChoice === 'second'
            ? resolved.options[1].iso
            : resolved.options[0].iso;
    }
    return null;
}

export function buildEntryCreatePayload(
    values: ActivityFormValues,
    allowsDecimal: boolean,
    timezone: string,
): EntryCreatePayload {
    const amountCheck = validateTargetAmountString(
        values.amount,
        allowsDecimal,
    );
    const normalizedAmount = amountCheck.ok
        ? amountCheck.normalized
        : values.amount.trim();

    const trimmedNote = values.note.trim();
    const payload: EntryCreatePayload = {
        amount: normalizedAmount,
    };

    if (values.timestampMode === 'earlier') {
        const performedAtIso = resolvePerformedAtIsoFromValues(
            values,
            timezone,
        );
        if (performedAtIso) {
            payload.performed_at = performedAtIso;
        }
    }

    if (trimmedNote.length > 0) {
        payload.note = trimmedNote;
    }

    return payload;
}

export function resolveApplicableTargetAtInstant(
    performedAtIso: string | null,
    targetsData?: HabitTargetsData | null,
    fallbackCurrentTarget?: Target | null,
): Target | null {
    if (performedAtIso === null) {
        return fallbackCurrentTarget ?? targetsData?.current ?? null;
    }

    if (!targetsData) {
        return null;
    }

    const instantMs = Date.parse(performedAtIso);
    if (!Number.isFinite(instantMs)) {
        return null;
    }

    const allTargets: Target[] = [
        targetsData.current,
        ...targetsData.history,
        ...(targetsData.pending ? [targetsData.pending] : []),
    ];

    for (const candidate of allTargets) {
        const fromMs = Date.parse(candidate.effective_from);
        const untilMs = candidate.effective_until
            ? Date.parse(candidate.effective_until)
            : null;

        if (
            Number.isFinite(fromMs) &&
            instantMs >= fromMs &&
            (untilMs === null || instantMs < untilMs)
        ) {
            return candidate;
        }
    }

    return null;
}

export function mapEntryApiFieldToFormField(
    apiField: string,
): keyof ActivityFormValues | null {
    switch (apiField) {
        case 'amount':
            return 'amount';
        case 'performed_at':
            return 'performedTime';
        case 'note':
            return 'note';
        default:
            return null;
    }
}
