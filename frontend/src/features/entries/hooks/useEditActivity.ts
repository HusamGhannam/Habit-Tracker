import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm, type FieldErrors } from 'react-hook-form';
import { useToast } from '@/components/ui/Toast';
import {
    fetchEntryDetails,
    updateEntry,
} from '@/features/entries/api/entriesApi';
import { invalidateAndRefreshAfterEntryMutation } from '@/features/entries/hooks/entryQueryInvalidation';
import {
    getEntryDetailsQueryKey,
    useActivityDetails,
} from '@/features/entries/hooks/useActivityDetails';
import {
    createActivityFormResolver,
    mapEntryApiFieldToFormField,
    resolveApplicableTargetAtInstant,
    resolvePerformedAtIsoFromValues,
    type ActivityFormValues,
    type AmbiguousOffsetChoice,
} from '@/features/entries/schemas/activityForm.schema';
import type {
    ActivityHabitContext,
    Entry,
    EntryEditDevOutcome,
    EntryUpdatePayload,
} from '@/features/entries/types/entry.types';
import { useHabitDetails } from '@/features/habits/hooks/useHabitDetails';
import type { Target } from '@/features/habits/types/habit.types';
import { useHabitTargets } from '@/features/targets/hooks/useHabitTargets';
import { normalizeApiError, type NormalizedApiError } from '@/lib/api/errors';
import {
    formatIsoAsDateAndTimeInZone,
    resolveZonedDateTime,
} from '@/lib/format/dates';
import { formatDecimalString } from '@/lib/format/numbers';
import {
    canStepDecimalAmount,
    exceedsFiveTimesTarget,
    findPredefinedUnit,
    stepDecimalAmount,
    validateTargetAmountString,
} from '@/lib/measurement/units';

export interface EntryConflictState {
    latestEntry: Entry;
    submittedAmount: string;
    submittedPerformedAt: string;
    submittedNote: string | null;
}

export interface UseEditActivityOptions {
    open: boolean;
    entryId: number | null;
    initialEntry?: Entry | null;
    habitContext: ActivityHabitContext | null;
    timezone: string;
    simulateOutcome?: EntryEditDevOutcome;
    onSuccess?: (result: { entry: Entry; refreshFailed: boolean }) => void;
    onClose: () => void;
}

interface InitialSnapshot {
    entryId: number;
    version: number;
    amountNormalized: string;
    performedAtIso: string;
    date: string;
    time: string;
    ambiguousOffsetChoice: AmbiguousOffsetChoice;
    note: string | null;
}

function buildSnapshotFromEntry(
    entry: Entry,
    timezone: string,
    allowsDecimal: boolean,
): { values: ActivityFormValues; snapshot: InitialSnapshot } {
    const wall = formatIsoAsDateAndTimeInZone(entry.performed_at, timezone);
    const resolution = resolveZonedDateTime(wall.date, wall.time, timezone);
    let offsetChoice: AmbiguousOffsetChoice = 'first';
    if (resolution.status === 'ambiguous') {
        const targetMs = Date.parse(entry.performed_at);
        const diffFirst = Math.abs(targetMs - resolution.options[0].utcMs);
        const diffSecond = Math.abs(targetMs - resolution.options[1].utcMs);
        if (diffSecond < diffFirst) {
            offsetChoice = 'second';
        }
    }

    const normalizedCheck = validateTargetAmountString(
        entry.amount,
        allowsDecimal,
    );
    const amountNormalized = normalizedCheck.ok
        ? normalizedCheck.normalized
        : entry.amount;

    const values: ActivityFormValues = {
        amount: entry.amount,
        timestampMode: 'earlier',
        performedDate: wall.date,
        performedTime: wall.time,
        ambiguousOffsetChoice: offsetChoice,
        note: entry.note ?? '',
    };

    const snapshot: InitialSnapshot = {
        entryId: entry.id,
        version: entry.version,
        amountNormalized,
        performedAtIso: entry.performed_at,
        date: wall.date,
        time: wall.time,
        ambiguousOffsetChoice: offsetChoice,
        note: entry.note ?? null,
    };

    return { values, snapshot };
}

export function useEditActivity({
    open,
    entryId,
    initialEntry = null,
    habitContext,
    timezone,
    simulateOutcome,
    onSuccess,
    onClose,
}: UseEditActivityOptions) {
    const queryClient = useQueryClient();
    const { notify } = useToast();

    const detailsQuery = useActivityDetails(entryId, {
        enabled: open && entryId !== null && entryId > 0,
    });

    const loadedEntry = detailsQuery.data?.entry ?? initialEntry;
    const habitId = loadedEntry?.habit_id ?? habitContext?.id ?? 0;

    const predefined = habitContext
        ? findPredefinedUnit(habitContext.unit)
        : undefined;
    const explicitAllowsDecimal =
        habitContext?.allows_decimal ?? predefined?.allowsDecimal;

    const habitDetailsQuery = useHabitDetails(habitId, {
        enabled:
            open &&
            habitId > 0 &&
            (!habitContext || explicitAllowsDecimal === undefined),
    });

    const resolvedHabit: ActivityHabitContext | null = useMemo(() => {
        if (habitContext && explicitAllowsDecimal !== undefined) {
            return habitContext;
        }
        const fetchedHabit = habitDetailsQuery.data?.data.habit;
        if (fetchedHabit) {
            return {
                id: fetchedHabit.id,
                name: fetchedHabit.name,
                icon: fetchedHabit.icon,
                color: fetchedHabit.color,
                unit: fetchedHabit.unit,
                allows_decimal: fetchedHabit.allows_decimal,
                unit_locked: fetchedHabit.unit_locked,
                status: fetchedHabit.status,
                current_target: fetchedHabit.current_target,
            };
        }
        return habitContext;
    }, [habitContext, explicitAllowsDecimal, habitDetailsQuery.data]);

    const allowsDecimal = useMemo(() => {
        if (resolvedHabit?.allows_decimal !== undefined) {
            return resolvedHabit.allows_decimal;
        }
        if (resolvedHabit) {
            const p = findPredefinedUnit(resolvedHabit.unit);
            if (p) return p.allowsDecimal;
        }
        return Boolean(loadedEntry?.amount.includes('.'));
    }, [resolvedHabit, loadedEntry]);

    const targetsQuery = useHabitTargets(habitId, {
        enabled: open && habitId > 0,
    });

    const resolver = useMemo(
        () => createActivityFormResolver(allowsDecimal, timezone),
        [allowsDecimal, timezone],
    );

    const form = useForm<ActivityFormValues>({
        defaultValues: {
            amount: initialEntry?.amount ?? '',
            timestampMode: 'earlier',
            performedDate: '',
            performedTime: '',
            ambiguousOffsetChoice: 'first',
            note: initialEntry?.note ?? '',
        },
        resolver,
        mode: 'onTouched',
    });

    const {
        reset,
        watch,
        setValue,
        setError,
        setFocus,
        handleSubmit,
        formState: { errors },
    } = form;

    const [snapshot, setSnapshot] = useState<InitialSnapshot | null>(null);
    const [submitError, setSubmitError] = useState<NormalizedApiError | null>(
        null,
    );
    const [uncertainMessage, setUncertainMessage] = useState<string | null>(
        null,
    );
    const [isReconciling, setIsReconciling] = useState(false);
    const [conflictState, setConflictState] =
        useState<EntryConflictState | null>(null);
    const [unusualConfirmOpen, setUnusualConfirmOpen] = useState(false);
    const [pendingConfirmTarget, setPendingConfirmTarget] =
        useState<Target | null>(null);
    const [closeConfirmPending, setCloseConfirmPending] = useState(false);
    const [noteExpanded, setNoteExpanded] = useState(false);
    const [lastPendingSubmission, setLastPendingSubmission] = useState<{
        payload: EntryUpdatePayload;
        submittedAmount: string;
        submittedPerformedAt: string;
        submittedNote: string | null;
    } | null>(null);

    const initializedSessionRef = useRef<string | null>(null);
    const inFlightRef = useRef(false);

    const mutation = useMutation({
        mutationFn: updateEntry,
    });

    useEffect(() => {
        if (!open) {
            initializedSessionRef.current = null;
            setSnapshot(null);
            setSubmitError(null);
            setUncertainMessage(null);
            setConflictState(null);
            setUnusualConfirmOpen(false);
            setPendingConfirmTarget(null);
            setCloseConfirmPending(false);
            setLastPendingSubmission(null);
            return;
        }

        if (!loadedEntry) return;
        const sessionKey = `${loadedEntry.id}:${loadedEntry.version}`;
        if (initializedSessionRef.current === null) {
            const { values, snapshot: nextSnapshot } = buildSnapshotFromEntry(
                loadedEntry,
                timezone,
                allowsDecimal,
            );
            initializedSessionRef.current = sessionKey;
            reset(values);
            setSnapshot(nextSnapshot);
            setNoteExpanded(Boolean(loadedEntry.note));
        }
    }, [open, loadedEntry, timezone, allowsDecimal, reset]);

    const amountValue = watch('amount');
    const performedDate = watch('performedDate');
    const performedTime = watch('performedTime');
    const ambiguousOffsetChoice = watch('ambiguousOffsetChoice');
    const noteValue = watch('note');

    const timestampChanged = useMemo(() => {
        if (!snapshot) return false;
        return (
            performedDate !== snapshot.date ||
            performedTime !== snapshot.time ||
            ambiguousOffsetChoice !== snapshot.ambiguousOffsetChoice
        );
    }, [snapshot, performedDate, performedTime, ambiguousOffsetChoice]);

    const selectedPerformedAtIso = useMemo(() => {
        if (!snapshot) return null;
        if (!timestampChanged) return snapshot.performedAtIso;
        return resolvePerformedAtIsoFromValues(
            {
                timestampMode: 'earlier',
                performedDate,
                performedTime,
                ambiguousOffsetChoice,
            },
            timezone,
        );
    }, [
        snapshot,
        timestampChanged,
        performedDate,
        performedTime,
        ambiguousOffsetChoice,
        timezone,
    ]);

    const computedDiff = useMemo(() => {
        if (!snapshot) {
            return {
                hasChanges: false,
                amountChanged: false,
                timestampChanged: false,
                noteChanged: false,
                normalizedAmount: amountValue.trim(),
                nextNote: noteValue.trim() || null,
            };
        }

        const amountCheck = validateTargetAmountString(
            amountValue,
            allowsDecimal,
        );
        const normalizedAmount = amountCheck.ok
            ? amountCheck.normalized
            : amountValue.trim();
        const amountChanged = normalizedAmount !== snapshot.amountNormalized;

        const trimmedNote = noteValue.trim();
        const nextNote = trimmedNote.length > 0 ? trimmedNote : null;
        const noteChanged = nextNote !== snapshot.note;

        return {
            hasChanges: amountChanged || timestampChanged || noteChanged,
            amountChanged,
            timestampChanged,
            noteChanged,
            normalizedAmount,
            nextNote,
        };
    }, [snapshot, amountValue, allowsDecimal, timestampChanged, noteValue]);

    const applicableTarget = useMemo(() => {
        return resolveApplicableTargetAtInstant(
            selectedPerformedAtIso,
            targetsQuery.data?.data ?? null,
            resolvedHabit?.current_target ?? null,
        );
    }, [selectedPerformedAtIso, targetsQuery.data, resolvedHabit]);

    const isArchived = resolvedHabit?.status === 'archived';
    const isPending = mutation.isPending || isReconciling;
    const isUncertain = Boolean(submitError?.isUncertain);

    const applyNormalizedFieldErrors = useCallback(
        (fields?: Record<string, string[]>) => {
            if (!fields) return;
            let firstField: keyof ActivityFormValues | null = null;
            for (const [apiField, messages] of Object.entries(fields)) {
                const msg = messages[0];
                if (!msg) continue;
                const mapped = mapEntryApiFieldToFormField(apiField);
                if (mapped) {
                    setError(mapped, { type: 'server', message: msg });
                    if (!firstField) firstField = mapped;
                }
            }
            if (firstField) {
                try {
                    setFocus(firstField);
                } catch {
                    // Ignore non-focusable element
                }
            }
        },
        [setError, setFocus],
    );

    const focusFirstError = useCallback(
        (formErrors: FieldErrors<ActivityFormValues>) => {
            const order: (keyof ActivityFormValues)[] = [
                'amount',
                'performedDate',
                'performedTime',
                'note',
            ];
            for (const key of order) {
                if (formErrors[key]) {
                    try {
                        setFocus(key);
                    } catch {
                        // Ignore
                    }
                    break;
                }
            }
        },
        [setFocus],
    );

    const executeUpdate = useCallback(
        async (values: ActivityFormValues) => {
            if (
                !loadedEntry ||
                !snapshot ||
                isArchived ||
                inFlightRef.current
            ) {
                return;
            }

            const amountCheck = validateTargetAmountString(
                values.amount,
                allowsDecimal,
            );
            const normalizedAmount = amountCheck.ok
                ? amountCheck.normalized
                : values.amount.trim();

            const timestampEdited =
                values.performedDate !== snapshot.date ||
                values.performedTime !== snapshot.time ||
                values.ambiguousOffsetChoice !== snapshot.ambiguousOffsetChoice;

            const nextPerformedIso = timestampEdited
                ? resolvePerformedAtIsoFromValues(
                      {
                          timestampMode: 'earlier',
                          performedDate: values.performedDate,
                          performedTime: values.performedTime,
                          ambiguousOffsetChoice: values.ambiguousOffsetChoice,
                      },
                      timezone,
                  )
                : snapshot.performedAtIso;

            const trimmedNote = values.note.trim();
            const nextNote = trimmedNote.length > 0 ? trimmedNote : null;

            const payload: EntryUpdatePayload = {
                version: snapshot.version,
            };

            if (normalizedAmount !== snapshot.amountNormalized) {
                payload.amount = normalizedAmount;
            }
            if (
                timestampEdited &&
                nextPerformedIso &&
                Date.parse(nextPerformedIso) !==
                    Date.parse(snapshot.performedAtIso)
            ) {
                payload.performed_at = nextPerformedIso;
            }
            if (nextNote !== snapshot.note) {
                payload.note = nextNote;
            }

            if (
                payload.amount === undefined &&
                payload.performed_at === undefined &&
                payload.note === undefined
            ) {
                return;
            }

            inFlightRef.current = true;
            setSubmitError(null);
            setUncertainMessage(null);
            setLastPendingSubmission({
                payload,
                submittedAmount: normalizedAmount,
                submittedPerformedAt:
                    nextPerformedIso ?? snapshot.performedAtIso,
                submittedNote: nextNote,
            });

            try {
                const response = await mutation.mutateAsync({
                    entryId: loadedEntry.id,
                    payload,
                    simulateOutcome: import.meta.env.DEV
                        ? simulateOutcome
                        : undefined,
                });

                const updatedEntry = response.data.entry;
                queryClient.setQueryData(
                    getEntryDetailsQueryKey(updatedEntry.id),
                    {
                        entry: updatedEntry,
                        etag: `"entry-${updatedEntry.id}-v${updatedEntry.version}"`,
                        meta: response.meta,
                    },
                );

                const refreshed = await invalidateAndRefreshAfterEntryMutation(
                    queryClient,
                    updatedEntry.habit_id,
                    updatedEntry.id,
                );

                const unitLabel = resolvedHabit?.unit ?? '';
                if (!refreshed) {
                    notify(
                        `Updated activity to +${formatDecimalString(updatedEntry.amount)} ${unitLabel}, though latest progress could not refresh yet.`,
                        'info',
                    );
                } else {
                    notify(
                        `Updated activity to +${formatDecimalString(updatedEntry.amount)} ${unitLabel}.`,
                        'success',
                    );
                }

                onSuccess?.({
                    entry: updatedEntry,
                    refreshFailed: !refreshed,
                });
                onClose();
            } catch (rawError) {
                const normalized = normalizeApiError(rawError);
                setSubmitError(normalized);

                if (normalized.isUncertain) {
                    setUncertainMessage(
                        'The request did not finish cleanly. Check the saved entry before retrying so changes are not misapplied.',
                    );
                } else if (normalized.code === 'VERSION_CONFLICT') {
                    try {
                        const latest = await fetchEntryDetails({
                            entryId: loadedEntry.id,
                        });
                        setConflictState({
                            latestEntry: latest.entry,
                            submittedAmount: normalizedAmount,
                            submittedPerformedAt:
                                nextPerformedIso ?? snapshot.performedAtIso,
                            submittedNote: nextNote,
                        });
                    } catch (fetchErr) {
                        const fetchNorm = normalizeApiError(fetchErr);
                        setSubmitError(fetchNorm);
                    }
                } else {
                    applyNormalizedFieldErrors(normalized.fields);
                }
            } finally {
                inFlightRef.current = false;
            }
        },
        [
            loadedEntry,
            snapshot,
            isArchived,
            allowsDecimal,
            timezone,
            mutation,
            simulateOutcome,
            queryClient,
            resolvedHabit,
            notify,
            onSuccess,
            onClose,
            applyNormalizedFieldErrors,
        ],
    );

    const handleValidSubmit = useCallback(
        async (values: ActivityFormValues) => {
            if (!loadedEntry || !snapshot || isArchived || isPending) return;
            if (!computedDiff.hasChanges) return;

            const amountCheck = validateTargetAmountString(
                values.amount,
                allowsDecimal,
            );
            if (!amountCheck.ok) return;

            const instantIso =
                values.performedDate !== snapshot.date ||
                values.performedTime !== snapshot.time ||
                values.ambiguousOffsetChoice !== snapshot.ambiguousOffsetChoice
                    ? resolvePerformedAtIsoFromValues(
                          {
                              timestampMode: 'earlier',
                              performedDate: values.performedDate,
                              performedTime: values.performedTime,
                              ambiguousOffsetChoice:
                                  values.ambiguousOffsetChoice,
                          },
                          timezone,
                      )
                    : snapshot.performedAtIso;

            const targetAtTime = resolveApplicableTargetAtInstant(
                instantIso,
                targetsQuery.data?.data ?? null,
                resolvedHabit?.current_target ?? null,
            );

            if (
                targetAtTime &&
                exceedsFiveTimesTarget(
                    amountCheck.normalized,
                    targetAtTime.amount,
                )
            ) {
                setPendingConfirmTarget(targetAtTime);
                setUnusualConfirmOpen(true);
                return;
            }

            await executeUpdate(values);
        },
        [
            loadedEntry,
            snapshot,
            isArchived,
            isPending,
            computedDiff.hasChanges,
            allowsDecimal,
            timezone,
            targetsQuery.data,
            resolvedHabit,
            executeUpdate,
        ],
    );

    const confirmUnusualAmount = useCallback(async () => {
        setUnusualConfirmOpen(false);
        await executeUpdate(form.getValues());
    }, [executeUpdate, form]);

    const cancelUnusualAmount = useCallback(() => {
        setUnusualConfirmOpen(false);
        setPendingConfirmTarget(null);
        try {
            setFocus('amount');
        } catch {
            // Ignore
        }
    }, [setFocus]);

    const reloadLatestFromConflict = useCallback(async () => {
        if (!loadedEntry) return;
        const latestEntry = conflictState?.latestEntry;
        if (latestEntry) {
            const { values, snapshot: nextSnapshot } = buildSnapshotFromEntry(
                latestEntry,
                timezone,
                allowsDecimal,
            );
            initializedSessionRef.current = `${latestEntry.id}:${latestEntry.version}`;
            reset(values);
            setSnapshot(nextSnapshot);
            setNoteExpanded(Boolean(latestEntry.note));
            setConflictState(null);
            setSubmitError(null);
            setUncertainMessage(null);
            await queryClient.invalidateQueries({
                queryKey: getEntryDetailsQueryKey(latestEntry.id),
            });
            return;
        }

        const refreshed = await detailsQuery.refetch();
        if (refreshed.data?.entry) {
            const { values, snapshot: nextSnapshot } = buildSnapshotFromEntry(
                refreshed.data.entry,
                timezone,
                allowsDecimal,
            );
            initializedSessionRef.current = `${refreshed.data.entry.id}:${refreshed.data.entry.version}`;
            reset(values);
            setSnapshot(nextSnapshot);
            setNoteExpanded(Boolean(refreshed.data.entry.note));
            setConflictState(null);
            setSubmitError(null);
            setUncertainMessage(null);
        }
    }, [
        loadedEntry,
        conflictState,
        timezone,
        allowsDecimal,
        reset,
        queryClient,
        detailsQuery,
    ]);

    const reconcileUncertainEdit = useCallback(async () => {
        if (!loadedEntry || !snapshot || isReconciling) return;
        setIsReconciling(true);
        try {
            const latest = await fetchEntryDetails({ entryId: loadedEntry.id });
            const latestEntry = latest.entry;
            queryClient.setQueryData(
                getEntryDetailsQueryKey(latestEntry.id),
                latest,
            );

            if (latestEntry.version === snapshot.version) {
                setSubmitError(null);
                setUncertainMessage(
                    `Checked server: version v${latestEntry.version} is unchanged. Your pending edits are still intact and ready to save again.`,
                );
                return;
            }

            const sameAmount =
                !lastPendingSubmission ||
                lastPendingSubmission.payload.amount === undefined ||
                latestEntry.amount === lastPendingSubmission.submittedAmount;
            const sameNote =
                !lastPendingSubmission ||
                lastPendingSubmission.payload.note === undefined ||
                (latestEntry.note ?? null) ===
                    lastPendingSubmission.submittedNote;
            const sameTime =
                !lastPendingSubmission ||
                lastPendingSubmission.payload.performed_at === undefined ||
                Date.parse(latestEntry.performed_at) ===
                    Date.parse(lastPendingSubmission.submittedPerformedAt);

            if (sameAmount && sameNote && sameTime) {
                const refreshed = await invalidateAndRefreshAfterEntryMutation(
                    queryClient,
                    latestEntry.habit_id,
                    latestEntry.id,
                );
                notify(
                    'Confirmed on the server: your activity update was saved.',
                    'success',
                );
                onSuccess?.({
                    entry: latestEntry,
                    refreshFailed: !refreshed,
                });
                onClose();
                return;
            }

            setConflictState({
                latestEntry,
                submittedAmount:
                    lastPendingSubmission?.submittedAmount ??
                    computedDiff.normalizedAmount,
                submittedPerformedAt:
                    lastPendingSubmission?.submittedPerformedAt ??
                    snapshot.performedAtIso,
                submittedNote:
                    lastPendingSubmission?.submittedNote ??
                    computedDiff.nextNote,
            });
            setSubmitError(null);
            setUncertainMessage(null);
        } catch (err) {
            const norm = normalizeApiError(err);
            setSubmitError(norm);
        } finally {
            setIsReconciling(false);
        }
    }, [
        loadedEntry,
        snapshot,
        isReconciling,
        queryClient,
        lastPendingSubmission,
        notify,
        onSuccess,
        onClose,
        computedDiff.normalizedAmount,
        computedDiff.nextNote,
    ]);

    const handleStepAmount = useCallback(
        (direction: 1 | -1) => {
            if (!resolvedHabit || isPending) return;
            const next = stepDecimalAmount(
                amountValue,
                direction,
                resolvedHabit.unit,
                allowsDecimal,
            );
            setValue('amount', next, {
                shouldDirty: true,
                shouldValidate: true,
                shouldTouch: true,
            });
        },
        [resolvedHabit, isPending, amountValue, allowsDecimal, setValue],
    );

    const handleSelectShortcut = useCallback(
        (value: string) => {
            if (isPending) return;
            setValue('amount', value, {
                shouldDirty: true,
                shouldValidate: true,
                shouldTouch: true,
            });
        },
        [isPending, setValue],
    );

    const handleRequestClose = useCallback(() => {
        if (isPending) return;
        if ((computedDiff.hasChanges || isUncertain) && !closeConfirmPending) {
            setCloseConfirmPending(true);
            return;
        }
        setCloseConfirmPending(false);
        onClose();
    }, [
        isPending,
        computedDiff.hasChanges,
        isUncertain,
        closeConfirmPending,
        onClose,
    ]);

    const forceClose = useCallback(() => {
        setCloseConfirmPending(false);
        onClose();
    }, [onClose]);

    const canStepMinus = resolvedHabit
        ? canStepDecimalAmount(
              amountValue,
              -1,
              resolvedHabit.unit,
              allowsDecimal,
          )
        : false;
    const canStepPlus = resolvedHabit
        ? canStepDecimalAmount(
              amountValue,
              1,
              resolvedHabit.unit,
              allowsDecimal,
          )
        : false;

    const amountValidation = validateTargetAmountString(
        amountValue,
        allowsDecimal,
    );

    return {
        form,
        errors,
        entry: loadedEntry,
        habit: resolvedHabit,
        allowsDecimal,
        applicableTarget,
        isLoadingDetails:
            detailsQuery.isLoading ||
            (!resolvedHabit && habitDetailsQuery.isLoading),
        isLoadingTargets: targetsQuery.isLoading,
        loadError: detailsQuery.isError
            ? normalizeApiError(detailsQuery.error)
            : null,
        refetchDetails: detailsQuery.refetch,
        amountValue,
        amountValidation,
        performedDate,
        performedTime,
        ambiguousOffsetChoice,
        noteValue,
        noteExpanded,
        setNoteExpanded,
        canStepMinus,
        canStepPlus,
        handleStepAmount,
        handleSelectShortcut,
        hasChanges: computedDiff.hasChanges,
        isInsideCurrentPeriod: false,
        selectedPerformedAtIso,
        isArchived,
        isPending,
        isUncertain,
        submitError,
        uncertainMessage,
        conflictState,
        setConflictState,
        reloadLatestFromConflict,
        reconcileUncertainEdit,
        unusualConfirmOpen,
        pendingConfirmTarget,
        confirmUnusualAmount,
        cancelUnusualAmount,
        closeConfirmPending,
        setCloseConfirmPending,
        handleRequestClose,
        forceClose,
        onSubmit: handleSubmit(handleValidSubmit, focusFirstError),
    };
}
