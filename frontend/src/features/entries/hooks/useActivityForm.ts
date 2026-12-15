import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm, type FieldErrors } from 'react-hook-form';
import { useToast } from '@/components/ui/Toast';
import { useRegisterActivity } from '@/features/entries/hooks/useRegisterActivity';
import {
    buildEntryCreatePayload,
    createActivityFormResolver,
    getActivityFormDefaults,
    mapEntryApiFieldToFormField,
    resolveApplicableTargetAtInstant,
    resolvePerformedAtIsoFromValues,
    type ActivityFormValues,
} from '@/features/entries/schemas/activityForm.schema';
import type {
    ActivityRegistrationDevOutcome,
    QuickLogHabitTargetContext,
} from '@/features/entries/types/entry.types';
import { useHabitDetails } from '@/features/habits/hooks/useHabitDetails';
import type {
    HabitDetailsDevScenario,
    Target,
} from '@/features/habits/types/habit.types';
import { useHabitTargets } from '@/features/targets/hooks/useHabitTargets';
import {
    canStepDecimalAmount,
    exceedsFiveTimesTarget,
    findPredefinedUnit,
    stepDecimalAmount,
    validateTargetAmountString,
} from '@/lib/measurement/units';

export interface UseActivityFormOptions {
    open: boolean;
    habit: QuickLogHabitTargetContext | null;
    timezone: string;
    previewScenario?: HabitDetailsDevScenario;
    simulateOutcome?: ActivityRegistrationDevOutcome;
    onHabitUpdated?: () => Promise<unknown> | void;
    onClose: () => void;
}

export function useActivityForm({
    open,
    habit,
    timezone,
    previewScenario,
    simulateOutcome,
    onHabitUpdated,
    onClose,
}: UseActivityFormOptions) {
    const { notify } = useToast();
    const registration = useRegisterActivity();
    const [unusualConfirmOpen, setUnusualConfirmOpen] = useState(false);
    const [pendingConfirmTarget, setPendingConfirmTarget] =
        useState<Target | null>(null);
    const [noteExpanded, setNoteExpanded] = useState(false);
    const [closeConfirmPending, setCloseConfirmPending] = useState(false);

    const habitId = habit?.id ?? 0;
    const predefined = habit ? findPredefinedUnit(habit.unit) : undefined;
    const explicitAllowsDecimal =
        habit?.allows_decimal ?? predefined?.allowsDecimal;

    // For custom-unit habits opened from Dashboard (where HabitSummary lacks allows_decimal),
    // fetch full HabitDetails quietly using cached TanStack Query data.
    const detailsQuery = useHabitDetails(habitId, {
        enabled: open && habitId > 0 && explicitAllowsDecimal === undefined,
        previewScenario,
    });

    const allowsDecimal = useMemo(() => {
        if (explicitAllowsDecimal !== undefined) {
            return explicitAllowsDecimal;
        }
        if (detailsQuery.data?.data.habit) {
            return detailsQuery.data.data.habit.allows_decimal;
        }
        return Boolean(
            habit?.target?.amount.includes('.') ||
            habit?.progress?.amount.includes('.'),
        );
    }, [explicitAllowsDecimal, detailsQuery.data, habit]);

    const resolver = useMemo(
        () => createActivityFormResolver(allowsDecimal, timezone),
        [allowsDecimal, timezone],
    );

    const form = useForm<ActivityFormValues>({
        defaultValues: getActivityFormDefaults(timezone),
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

    const timestampMode = watch('timestampMode');
    const amountValue = watch('amount');
    const performedDate = watch('performedDate');
    const performedTime = watch('performedTime');
    const ambiguousOffsetChoice = watch('ambiguousOffsetChoice');
    const noteValue = watch('note');

    const targetsQuery = useHabitTargets(habitId, {
        enabled: open && habitId > 0 && timestampMode === 'earlier',
        previewScenario,
    });

    const { discardPendingIntent } = registration;

    useEffect(() => {
        if (!open || habitId <= 0) return;
        reset(getActivityFormDefaults(timezone));
        discardPendingIntent();
        setUnusualConfirmOpen(false);
        setPendingConfirmTarget(null);
        setNoteExpanded(false);
        setCloseConfirmPending(false);
    }, [open, habitId, timezone, reset, discardPendingIntent]);

    const selectedPerformedAtIso = useMemo(
        () =>
            resolvePerformedAtIsoFromValues(
                {
                    timestampMode,
                    performedDate,
                    performedTime,
                    ambiguousOffsetChoice,
                },
                timezone,
            ),
        [
            timestampMode,
            performedDate,
            performedTime,
            ambiguousOffsetChoice,
            timezone,
        ],
    );

    const applicableTarget = useMemo(() => {
        if (!habit) return null;
        return resolveApplicableTargetAtInstant(
            selectedPerformedAtIso,
            targetsQuery.data?.data ?? null,
            habit.target,
        );
    }, [habit, selectedPerformedAtIso, targetsQuery.data]);

    const isArchived = habit?.status === 'archived';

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
                    // Fallback when input cannot be focused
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
                        // Ignore non-focusable widgets
                    }
                    break;
                }
            }
        },
        [setFocus],
    );

    const performRegistration = useCallback(
        async (values: ActivityFormValues) => {
            if (!habit || isArchived) return;

            const payload = buildEntryCreatePayload(
                values,
                allowsDecimal,
                timezone,
            );

            const outcome = await registration.submit({
                habitId: habit.id,
                payload,
                wasUnlockedBefore: !habit.unit_locked,
                simulateOutcome,
            });

            if (outcome.ok) {
                if (outcome.result.refreshFailed) {
                    notify(
                        `Saved +${outcome.result.entry.amount} ${habit.unit}, though latest overall progress could not refresh yet.`,
                        'info',
                    );
                } else {
                    notify(
                        outcome.result.idempotencyReplayed
                            ? `Confirmed existing +${outcome.result.entry.amount} ${habit.unit} entry for ${habit.name}.`
                            : `Logged +${outcome.result.entry.amount} ${habit.unit} for ${habit.name}.`,
                        'success',
                    );
                }
                if (onHabitUpdated && !outcome.result.refreshFailed) {
                    await onHabitUpdated();
                }
            } else {
                applyNormalizedFieldErrors(outcome.error.fields);
            }
        },
        [
            habit,
            isArchived,
            allowsDecimal,
            timezone,
            registration,
            simulateOutcome,
            notify,
            onHabitUpdated,
            applyNormalizedFieldErrors,
        ],
    );

    const handleValidSubmit = useCallback(
        async (values: ActivityFormValues) => {
            if (!habit || isArchived || registration.isPending) return;

            const validation = validateTargetAmountString(
                values.amount,
                allowsDecimal,
            );
            if (!validation.ok) return;

            const instantIso = resolvePerformedAtIsoFromValues(
                values,
                timezone,
            );
            const targetAtTime = resolveApplicableTargetAtInstant(
                instantIso,
                targetsQuery.data?.data ?? null,
                habit.target,
            );

            if (
                targetAtTime &&
                exceedsFiveTimesTarget(
                    validation.normalized,
                    targetAtTime.amount,
                )
            ) {
                setPendingConfirmTarget(targetAtTime);
                setUnusualConfirmOpen(true);
                return;
            }

            await performRegistration(values);
        },
        [
            habit,
            isArchived,
            registration.isPending,
            allowsDecimal,
            timezone,
            targetsQuery.data,
            performRegistration,
        ],
    );

    const confirmUnusualAmount = useCallback(async () => {
        setUnusualConfirmOpen(false);
        const values = form.getValues();
        await performRegistration(values);
    }, [form, performRegistration]);

    const cancelUnusualAmount = useCallback(() => {
        setUnusualConfirmOpen(false);
        setPendingConfirmTarget(null);
        try {
            setFocus('amount');
        } catch {
            // Ignore focus error
        }
    }, [setFocus]);

    const handleRetrySameRequest = useCallback(async () => {
        if (!habit) return;
        const outcome = await registration.retrySameRequest(simulateOutcome);
        if (!outcome) return;
        if (outcome.ok) {
            if (outcome.result.refreshFailed) {
                notify(
                    `Saved +${outcome.result.entry.amount} ${habit.unit}, though latest progress could not refresh yet.`,
                    'info',
                );
            } else {
                notify(
                    outcome.result.idempotencyReplayed
                        ? `Confirmed your earlier +${outcome.result.entry.amount} ${habit.unit} entry without duplicating it.`
                        : `Logged +${outcome.result.entry.amount} ${habit.unit} for ${habit.name}.`,
                    'success',
                );
            }
            if (onHabitUpdated && !outcome.result.refreshFailed) {
                await onHabitUpdated();
            }
        } else {
            applyNormalizedFieldErrors(outcome.error.fields);
        }
    }, [
        habit,
        registration,
        simulateOutcome,
        notify,
        onHabitUpdated,
        applyNormalizedFieldErrors,
    ]);

    const handleStepAmount = useCallback(
        (direction: 1 | -1) => {
            if (!habit || registration.isPending) return;
            const next = stepDecimalAmount(
                amountValue,
                direction,
                habit.unit,
                allowsDecimal,
            );
            setValue('amount', next, {
                shouldDirty: true,
                shouldValidate: true,
                shouldTouch: true,
            });
        },
        [habit, registration.isPending, amountValue, allowsDecimal, setValue],
    );

    const canStepMinus = habit
        ? canStepDecimalAmount(amountValue, -1, habit.unit, allowsDecimal)
        : false;
    const canStepPlus = habit
        ? canStepDecimalAmount(amountValue, 1, habit.unit, allowsDecimal)
        : false;

    const handleSelectShortcut = useCallback(
        (value: string) => {
            if (registration.isPending) return;
            setValue('amount', value, {
                shouldDirty: true,
                shouldValidate: true,
                shouldTouch: true,
            });
            try {
                setFocus('amount');
            } catch {
                // Ignore
            }
        },
        [registration.isPending, setValue, setFocus],
    );

    const handleLogAnother = useCallback(() => {
        registration.discardPendingIntent();
        const defaults = getActivityFormDefaults(timezone);
        reset(defaults);
        setNoteExpanded(false);
        setUnusualConfirmOpen(false);
        setCloseConfirmPending(false);
    }, [registration, timezone, reset]);

    const handleRequestClose = useCallback(() => {
        if (registration.isPending) {
            return;
        }
        if (registration.hasUncertainIntent && !closeConfirmPending) {
            setCloseConfirmPending(true);
            return;
        }
        setCloseConfirmPending(false);
        onClose();
    }, [
        registration.isPending,
        registration.hasUncertainIntent,
        closeConfirmPending,
        onClose,
    ]);

    const forceClose = useCallback(() => {
        registration.discardPendingIntent();
        setCloseConfirmPending(false);
        onClose();
    }, [registration, onClose]);

    const amountValidation = validateTargetAmountString(
        amountValue,
        allowsDecimal,
    );

    return {
        form,
        errors,
        allowsDecimal,
        applicableTarget,
        isLoadingHistoricalTarget:
            timestampMode === 'earlier' && targetsQuery.isLoading,
        selectedPerformedAtIso,
        timestampMode,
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
        onSubmit: handleSubmit(handleValidSubmit, focusFirstError),
        unusualConfirmOpen,
        pendingConfirmTarget,
        confirmUnusualAmount,
        cancelUnusualAmount,
        registration,
        handleRetrySameRequest,
        handleLogAnother,
        closeConfirmPending,
        setCloseConfirmPending,
        handleRequestClose,
        forceClose,
        isArchived,
    };
}
