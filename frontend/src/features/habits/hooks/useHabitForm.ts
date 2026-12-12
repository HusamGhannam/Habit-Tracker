import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm, type FieldErrors } from 'react-hook-form';
import { useBlocker, useNavigate } from 'react-router';
import { useToast } from '@/components/ui/Toast';
import {
    createHabit,
    fetchHabitDetails,
    updateHabit,
} from '@/features/habits/api/habitsApi';
import {
    buildCreateHabitPayload,
    buildUpdateHabitPayload,
    createHabitFormResolver,
    getCreateHabitDefaults,
    habitToFormValues,
    mapApiFieldToFormField,
    type HabitFormValues,
} from '@/features/habits/schemas/habitForm.schema';
import type {
    HabitDetails,
    HabitFormDevScenario,
    HabitSubmitDevOutcome,
} from '@/features/habits/types/habit.types';
import { normalizeApiError, type NormalizedApiError } from '@/lib/api/errors';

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

export interface UseHabitFormOptions {
    mode: 'create' | 'edit';
    habitId?: number;
    previewScenario?: HabitFormDevScenario;
    submitOutcome?: HabitSubmitDevOutcome;
}

export function useHabitForm({
    mode,
    habitId,
    previewScenario = 'default',
    submitOutcome = 'success',
}: UseHabitFormOptions) {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { notify } = useToast();

    const [loadedDetails, setLoadedDetails] = useState<HabitDetails | null>(
        null,
    );
    const [submitError, setSubmitError] = useState<NormalizedApiError | null>(
        null,
    );
    const [versionConflict, setVersionConflict] = useState(false);

    const initializedKeyRef = useRef<string | null>(null);
    const allowNavigationRef = useRef(false);
    const inFlightRef = useRef(false);
    const creationIntentRef = useRef<{
        key: string;
        signature: string;
    } | null>(null);

    const isSimulatedLoading =
        mode === 'edit' && import.meta.env.DEV && previewScenario === 'loading';

    const detailQuery = useQuery({
        queryKey: import.meta.env.DEV
            ? ['dev-preview', 'habit', habitId, previewScenario]
            : ['private', 'current', 'habit', habitId, 'details'],
        queryFn: ({ signal }) =>
            fetchHabitDetails({
                habitId: habitId ?? 0,
                signal,
                previewScenario: import.meta.env.DEV
                    ? previewScenario
                    : undefined,
            }),
        enabled: mode === 'edit' && Boolean(habitId) && !isSimulatedLoading,
        staleTime: 30_000,
        refetchOnWindowFocus: false,
    });

    const form = useForm<HabitFormValues>({
        defaultValues: getCreateHabitDefaults(),
        resolver: createHabitFormResolver(mode),
        mode: 'onTouched',
    });

    const {
        reset,
        setError,
        setFocus,
        formState: { isDirty, isSubmitting },
    } = form;

    // Initialize edit form from fetched data without clobbering unsaved local edits
    useEffect(() => {
        if (mode !== 'edit' || !detailQuery.data) return;

        const details = detailQuery.data.data;
        const initKey = `${details.habit.id}:${previewScenario}`;
        if (initializedKeyRef.current !== initKey) {
            initializedKeyRef.current = initKey;
            setLoadedDetails(details);
            setSubmitError(null);
            setVersionConflict(false);
            reset(habitToFormValues(details.habit));
        }
    }, [mode, detailQuery.data, previewScenario, reset]);

    // Reset tracking when switching scenario or route ID in edit mode
    useEffect(() => {
        if (mode === 'create') {
            initializedKeyRef.current = null;
            setLoadedDetails(null);
            setSubmitError(null);
            setVersionConflict(false);
            allowNavigationRef.current = false;
            return;
        }
        setSubmitError(null);
        setVersionConflict(false);
    }, [mode, habitId, previewScenario]);

    // Browser refresh/tab close warning while dirty
    useEffect(() => {
        if (!isDirty) return;
        const handleBeforeUnload = (event: BeforeUnloadEvent) => {
            if (allowNavigationRef.current) return;
            event.preventDefault();
            event.returnValue = '';
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () =>
            window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isDirty]);

    const blocker = useBlocker(
        ({ currentLocation, nextLocation }) =>
            isDirty &&
            !allowNavigationRef.current &&
            currentLocation.pathname !== nextLocation.pathname,
    );

    const createMutation = useMutation({
        mutationFn: createHabit,
    });

    const updateMutation = useMutation({
        mutationFn: updateHabit,
    });

    const focusFirstFieldError = useCallback(
        (errors: FieldErrors<HabitFormValues>) => {
            const orderedFields: (keyof HabitFormValues)[] = [
                'name',
                'description',
                'motivation',
                'unit',
                'allows_decimal',
                'targetAmount',
                'targetPeriod',
                'color',
                'icon',
            ];
            for (const field of orderedFields) {
                if (errors[field]) {
                    try {
                        setFocus(field);
                    } catch {
                        // Non-focusable custom controls fall back cleanly
                    }
                    break;
                }
            }
        },
        [setFocus],
    );

    const applyApiFieldErrors = useCallback(
        (fields: Record<string, string[]>) => {
            let firstMappedField: keyof HabitFormValues | null = null;
            for (const [apiField, messages] of Object.entries(fields)) {
                const message = messages[0];
                if (!message) continue;
                const mapped = mapApiFieldToFormField(apiField);
                if (mapped) {
                    setError(mapped, { type: 'server', message });
                    if (!firstMappedField) {
                        firstMappedField = mapped;
                    }
                }
            }
            if (firstMappedField) {
                try {
                    setFocus(firstMappedField);
                } catch {
                    // Ignore focus errors on custom widgets
                }
            }
        },
        [setError, setFocus],
    );

    const handleValidSubmit = useCallback(
        async (values: HabitFormValues) => {
            if (inFlightRef.current) return;
            inFlightRef.current = true;
            setSubmitError(null);
            setVersionConflict(false);

            try {
                if (mode === 'create') {
                    const payload = buildCreateHabitPayload(values);
                    const signature = JSON.stringify(payload);
                    if (
                        !creationIntentRef.current ||
                        creationIntentRef.current.signature !== signature
                    ) {
                        creationIntentRef.current = {
                            key: crypto.randomUUID(),
                            signature,
                        };
                    }

                    const result = await createMutation.mutateAsync({
                        payload,
                        idempotencyKey: creationIntentRef.current.key,
                        simulateOutcome: import.meta.env.DEV
                            ? submitOutcome
                            : undefined,
                    });

                    creationIntentRef.current = null;
                    await Promise.all([
                        queryClient.invalidateQueries({
                            queryKey: ['private', 'current', 'dashboard'],
                        }),
                        queryClient.invalidateQueries({
                            queryKey: ['dev-preview', 'dashboard'],
                        }),
                        queryClient.invalidateQueries({
                            queryKey: ['private', 'current', 'habits'],
                        }),
                        queryClient.invalidateQueries({
                            queryKey: ['dev-preview', 'habits'],
                        }),
                        queryClient.invalidateQueries({
                            queryKey: ['private', 'current', 'analytics'],
                        }),
                        queryClient.invalidateQueries({
                            queryKey: ['dev-preview', 'analytics'],
                        }),
                    ]);

                    notify(
                        `Created "${result.data.name}". Start logging whenever you are ready.`,
                        'success',
                    );
                    allowNavigationRef.current = true;
                    reset(values);
                    navigate('/habits');
                    return;
                }

                if (!loadedDetails) return;
                const targetHabit = loadedDetails.habit;
                if (targetHabit.status === 'archived') {
                    return;
                }

                const payload = buildUpdateHabitPayload(values, targetHabit);
                const hasChanges = Object.keys(payload).some(
                    (key) => key !== 'version',
                );
                if (!hasChanges) {
                    allowNavigationRef.current = true;
                    navigate('/habits');
                    return;
                }

                const result = await updateMutation.mutateAsync({
                    habitId: targetHabit.id,
                    payload,
                    simulateOutcome: import.meta.env.DEV
                        ? submitOutcome
                        : undefined,
                });

                await Promise.all([
                    queryClient.invalidateQueries({
                        queryKey: ['private', 'current', 'dashboard'],
                    }),
                    queryClient.invalidateQueries({
                        queryKey: ['dev-preview', 'dashboard'],
                    }),
                    queryClient.invalidateQueries({
                        queryKey: ['private', 'current', 'habits'],
                    }),
                    queryClient.invalidateQueries({
                        queryKey: ['dev-preview', 'habits'],
                    }),
                    queryClient.invalidateQueries({
                        queryKey: [
                            'private',
                            'current',
                            'habit',
                            targetHabit.id,
                        ],
                    }),
                    queryClient.invalidateQueries({
                        queryKey: ['dev-preview', 'habit', targetHabit.id],
                    }),
                    queryClient.invalidateQueries({
                        queryKey: ['private', 'current', 'analytics'],
                    }),
                    queryClient.invalidateQueries({
                        queryKey: ['dev-preview', 'analytics'],
                    }),
                ]);

                notify(`Saved changes to "${result.data.name}".`, 'success');
                allowNavigationRef.current = true;
                reset(habitToFormValues(result.data));
                navigate('/habits');
            } catch (rawError) {
                const normalized = toNormalizedError(rawError);
                setSubmitError(normalized);

                if (normalized.code === 'VERSION_CONFLICT') {
                    setVersionConflict(true);
                }

                if (normalized.code === 'UNIT_LOCKED' && loadedDetails) {
                    setLoadedDetails({
                        ...loadedDetails,
                        habit: {
                            ...loadedDetails.habit,
                            unit_locked: true,
                        },
                    });
                }

                if (normalized.fields) {
                    applyApiFieldErrors(normalized.fields);
                }
            } finally {
                inFlightRef.current = false;
            }
        },
        [
            mode,
            submitOutcome,
            createMutation,
            updateMutation,
            loadedDetails,
            queryClient,
            notify,
            navigate,
            reset,
            applyApiFieldErrors,
        ],
    );

    const onSubmit = form.handleSubmit(handleValidSubmit, focusFirstFieldError);

    const reloadLatestVersion = useCallback(async () => {
        if (mode !== 'edit') return;
        const result = await detailQuery.refetch();
        if (result.data) {
            const fresh = result.data.data;
            initializedKeyRef.current = `${fresh.habit.id}:${previewScenario}`;
            setLoadedDetails(fresh);
            setVersionConflict(false);
            setSubmitError(null);
            reset(habitToFormValues(fresh.habit));
            notify('Loaded the latest habit version.', 'info');
        }
    }, [mode, detailQuery, previewScenario, reset, notify]);

    const handleCancel = useCallback(() => {
        navigate('/habits');
    }, [navigate]);

    return {
        form,
        onSubmit,
        handleCancel,
        loadedDetails,
        isLoadingDetails:
            mode === 'edit' && (isSimulatedLoading || detailQuery.isLoading),
        detailsError:
            mode === 'edit' && !isSimulatedLoading && detailQuery.isError
                ? toNormalizedError(detailQuery.error)
                : null,
        refetchDetails: detailQuery.refetch,
        isSubmitting:
            isSubmitting ||
            createMutation.isPending ||
            updateMutation.isPending,
        submitError,
        versionConflict,
        reloadLatestVersion,
        blocker,
        allowNavigationRef,
        isArchived: loadedDetails?.habit.status === 'archived',
    };
}
