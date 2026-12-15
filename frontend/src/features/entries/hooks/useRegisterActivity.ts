import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { registerActivity } from '@/features/entries/api/entriesApi';
import type {
    ActivityRegistrationDevOutcome,
    Entry,
    EntryCreatePayload,
    RegistrationStatus,
} from '@/features/entries/types/entry.types';
import type { HabitSummary } from '@/features/habits/types/habit.types';
import { normalizeApiError, type NormalizedApiError } from '@/lib/api/errors';

export interface ConfirmedActivityResult {
    entry: Entry;
    habitSummary: HabitSummary;
    idempotencyReplayed: boolean;
    newlyLockedUnit: boolean;
    refreshFailed: boolean;
}

interface PendingSubmissionIntent {
    idempotencyKey: string;
    habitId: number;
    payload: EntryCreatePayload;
    wasUnlockedBefore: boolean;
}

function toNormalizedError(error: unknown): NormalizedApiError {
    if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        'status' in error &&
        'message' in error &&
        'isUncertain' in error
    ) {
        const candidate = error as NormalizedApiError;
        return {
            status: candidate.status,
            code: String(candidate.code),
            message: String(candidate.message),
            fields: candidate.fields,
            isUncertain: Boolean(candidate.isUncertain),
        };
    }
    return normalizeApiError(error);
}

export function useRegisterActivity() {
    const queryClient = useQueryClient();

    const [status, setStatus] = useState<RegistrationStatus>('ready');
    const [confirmed, setConfirmed] = useState<ConfirmedActivityResult | null>(
        null,
    );
    const [error, setError] = useState<NormalizedApiError | null>(null);
    const [isRefreshingProgress, setIsRefreshingProgress] = useState(false);

    const intentRef = useRef<PendingSubmissionIntent | null>(null);
    const inFlightRef = useRef(false);

    const mutation = useMutation({
        mutationFn: registerActivity,
    });

    const refreshHabitRelatedQueries = useCallback(
        async (habitId: number): Promise<boolean> => {
            setIsRefreshingProgress(true);
            try {
                await Promise.all([
                    queryClient.refetchQueries(
                        {
                            queryKey: ['private', 'current', 'dashboard'],
                            type: 'active',
                        },
                        { throwOnError: true },
                    ),
                    queryClient.refetchQueries(
                        {
                            queryKey: ['dev-preview', 'dashboard'],
                            type: 'active',
                        },
                        { throwOnError: true },
                    ),
                ]);

                await Promise.all([
                    queryClient.invalidateQueries({
                        queryKey: ['private', 'current', 'habit', habitId],
                    }),
                    queryClient.invalidateQueries({
                        queryKey: ['dev-preview', 'habit', habitId],
                    }),
                    queryClient.invalidateQueries({
                        queryKey: ['private', 'current', 'habits'],
                    }),
                    queryClient.invalidateQueries({
                        queryKey: ['dev-preview', 'habits'],
                    }),
                    queryClient.invalidateQueries({
                        queryKey: ['private', 'current', 'entries'],
                    }),
                    queryClient.invalidateQueries({
                        queryKey: ['dev-preview', 'entries'],
                    }),
                    queryClient.invalidateQueries({
                        queryKey: ['private', 'current', 'analytics'],
                    }),
                    queryClient.invalidateQueries({
                        queryKey: ['dev-preview', 'analytics'],
                    }),
                ]);

                return true;
            } catch {
                return false;
            } finally {
                setIsRefreshingProgress(false);
            }
        },
        [queryClient],
    );

    const executeSubmission = useCallback(
        async (
            intent: PendingSubmissionIntent,
            simulateOutcome?: ActivityRegistrationDevOutcome,
        ): Promise<
            | { ok: true; result: ConfirmedActivityResult }
            | { ok: false; error: NormalizedApiError }
        > => {
            if (inFlightRef.current) {
                return {
                    ok: false,
                    error: {
                        status: null,
                        code: 'SUBMISSION_IN_PROGRESS',
                        message: 'Registration is already in progress.',
                        isUncertain: false,
                    },
                };
            }

            inFlightRef.current = true;
            setStatus('pending');
            setError(null);

            try {
                const response = await mutation.mutateAsync({
                    habitId: intent.habitId,
                    payload: intent.payload,
                    idempotencyKey: intent.idempotencyKey,
                    simulateOutcome: import.meta.env.DEV
                        ? simulateOutcome
                        : undefined,
                });

                const idempotencyReplayed = Boolean(
                    response.meta?.idempotency_replayed,
                );
                const newlyLockedUnit =
                    intent.wasUnlockedBefore &&
                    response.data.habit_summary.unit_locked;

                intentRef.current = null;

                const refreshed = await refreshHabitRelatedQueries(
                    intent.habitId,
                );

                const confirmedResult: ConfirmedActivityResult = {
                    entry: response.data.entry,
                    habitSummary: response.data.habit_summary,
                    idempotencyReplayed,
                    newlyLockedUnit,
                    refreshFailed: !refreshed,
                };

                setConfirmed(confirmedResult);
                setStatus('confirmed');
                return { ok: true, result: confirmedResult };
            } catch (rawError) {
                const normalized = toNormalizedError(rawError);
                setError(normalized);

                if (normalized.isUncertain) {
                    setStatus('uncertain');
                } else {
                    if (
                        normalized.code !== 'IDEMPOTENCY_KEY_CONFLICT' &&
                        normalized.code !== 'PROCESSED_RESOURCE_DELETED'
                    ) {
                        intentRef.current = null;
                    }
                    setStatus('rejected');
                }

                return { ok: false, error: normalized };
            } finally {
                inFlightRef.current = false;
            }
        },
        [mutation, refreshHabitRelatedQueries],
    );

    const submit = useCallback(
        async ({
            habitId,
            payload,
            wasUnlockedBefore,
            simulateOutcome,
        }: {
            habitId: number;
            payload: EntryCreatePayload;
            wasUnlockedBefore: boolean;
            simulateOutcome?: ActivityRegistrationDevOutcome;
        }) => {
            // Preserve identical key + frozen payload if retrying an active uncertain intent,
            // or start a fresh UUID for any distinct submission intent.
            const nextIntent: PendingSubmissionIntent = {
                idempotencyKey: crypto.randomUUID(),
                habitId,
                payload: structuredClone(payload),
                wasUnlockedBefore,
            };
            intentRef.current = nextIntent;
            setConfirmed(null);
            return executeSubmission(nextIntent, simulateOutcome);
        },
        [executeSubmission],
    );

    const retrySameRequest = useCallback(
        async (simulateOutcome?: ActivityRegistrationDevOutcome) => {
            if (!intentRef.current) return null;
            return executeSubmission(intentRef.current, simulateOutcome);
        },
        [executeSubmission],
    );

    const retryPostSaveRefresh = useCallback(async () => {
        if (!confirmed) return false;
        const ok = await refreshHabitRelatedQueries(confirmed.entry.habit_id);
        if (ok) {
            setConfirmed((prev) =>
                prev ? { ...prev, refreshFailed: false } : prev,
            );
        }
        return ok;
    }, [confirmed, refreshHabitRelatedQueries]);

    const discardPendingIntent = useCallback(() => {
        if (inFlightRef.current) return;
        intentRef.current = null;
        setError(null);
        setConfirmed(null);
        setStatus('ready');
    }, []);

    return {
        status,
        confirmed,
        error,
        isPending: status === 'pending',
        isRefreshingProgress,
        hasUncertainIntent:
            status === 'uncertain' && intentRef.current !== null,
        submit,
        retrySameRequest,
        retryPostSaveRefresh,
        discardPendingIntent,
    };
}
