import { RefreshCw } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormFieldError } from '@/components/feedback/FormFieldError';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useToast } from '@/components/ui/Toast';
import type {
    ActionDevOutcome,
    Habit,
    PendingTargetScheduleData,
    TrackingFrequency,
} from '@/features/habits/types/habit.types';
import { TargetTransitionNotice } from '@/features/targets/components/TargetTransitionNotice';
import { useSchedulePendingTargetMutation } from '@/features/targets/hooks/useHabitTargets';
import {
    buildPendingTargetPayload,
    createChangeTargetResolver,
    type ChangeTargetFormValues,
} from '@/features/targets/schemas/targetForm.schema';
import { normalizeApiError, type NormalizedApiError } from '@/lib/api/errors';
import { formatLongDate } from '@/lib/format/dates';
import {
    formatDecimalString,
    formatFrequencyLabel,
} from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

const FREQUENCY_OPTIONS: readonly {
    value: TrackingFrequency;
    label: string;
}[] = [
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' },
] as const;

export interface ChangeTargetDialogProps {
    open: boolean;
    onClose: () => void;
    habit: Habit;
    timezone: string;
    onReloadLatest: () => Promise<unknown>;
    onScheduled?: (data: PendingTargetScheduleData) => void;
    simulateOutcome?: ActionDevOutcome;
}

export function ChangeTargetDialog({
    open,
    onClose,
    habit,
    timezone,
    onReloadLatest,
    onScheduled,
    simulateOutcome,
}: ChangeTargetDialogProps) {
    const formId = useId();
    const amountInputId = useId();
    const amountErrorId = useId();
    const amountHintId = useId();

    const { notify } = useToast();
    const mutation = useSchedulePendingTargetMutation();

    const [submitError, setSubmitError] = useState<NormalizedApiError | null>(
        null,
    );
    const [versionConflict, setVersionConflict] = useState(false);
    const [reloadingVersion, setReloadingVersion] = useState(false);
    const inFlightRef = useRef(false);

    const baseTarget = habit.pending_target ?? habit.current_target;

    const form = useForm<ChangeTargetFormValues>({
        defaultValues: {
            amount: formatDecimalString(baseTarget.amount),
            period: baseTarget.period,
        },
        resolver: createChangeTargetResolver(habit.allows_decimal),
        mode: 'onTouched',
    });

    const {
        register,
        watch,
        setValue,
        setError,
        reset,
        handleSubmit,
        formState: { errors },
    } = form;

    useEffect(() => {
        if (!open) return;
        const nextBase = habit.pending_target ?? habit.current_target;
        reset({
            amount: formatDecimalString(nextBase.amount),
            period: nextBase.period,
        });
        setSubmitError(null);
        setVersionConflict(false);
    }, [open, habit.id, habit.current_target, habit.pending_target, reset]);

    const watchedAmount = watch('amount');
    const watchedPeriod = watch('period');

    const handleValidSubmit = async (values: ChangeTargetFormValues) => {
        if (inFlightRef.current || habit.status === 'archived') return;
        inFlightRef.current = true;
        setSubmitError(null);
        setVersionConflict(false);

        try {
            const payload = buildPendingTargetPayload(
                values,
                habit.allows_decimal,
                habit.version,
            );

            const response = await mutation.mutateAsync({
                habitId: habit.id,
                payload,
                simulateOutcome: import.meta.env.DEV
                    ? simulateOutcome
                    : undefined,
            });

            const result = response.data;
            if (result.pending_target) {
                const effectiveLabel = formatLongDate(
                    result.pending_target.effective_from,
                    timezone,
                );
                const streakNote = result.streaks_will_restart
                    ? ' Current streaks will restart when the new frequency begins.'
                    : '';
                notify(
                    `Scheduled ${formatDecimalString(result.pending_target.amount)} ${habit.unit} (${formatFrequencyLabel(result.pending_target.period).toLowerCase()}) starting ${effectiveLabel}.${streakNote}`,
                    'success',
                );
            } else {
                notify('Target stays at its current configuration.', 'info');
            }

            onScheduled?.(result);
            onClose();
        } catch (rawError) {
            const normalized = normalizeApiError(rawError);
            setSubmitError(normalized);
            if (normalized.code === 'VERSION_CONFLICT') {
                setVersionConflict(true);
            }
            if (normalized.fields?.amount?.[0]) {
                setError('amount', {
                    type: 'server',
                    message: normalized.fields.amount[0],
                });
            }
            if (normalized.fields?.period?.[0]) {
                setError('period', {
                    type: 'server',
                    message: normalized.fields.period[0],
                });
            }
        } finally {
            inFlightRef.current = false;
        }
    };

    const handleReloadLatestClick = async () => {
        setReloadingVersion(true);
        try {
            await onReloadLatest();
            setVersionConflict(false);
            setSubmitError(null);
            notify(
                'Reloaded the latest habit version. Your entered target values were kept.',
                'info',
            );
        } finally {
            setReloadingVersion(false);
        }
    };

    const isSubmitting = mutation.isPending;

    return (
        <Dialog
            open={open}
            onClose={() => {
                if (!isSubmitting) {
                    onClose();
                }
            }}
            title="Change target"
            description="Schedule an upcoming goal adjustment while keeping past and current periods accurate."
            footer={
                <>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={isSubmitting}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        form={formId}
                        variant="primary"
                        loading={isSubmitting}
                        disabled={habit.status === 'archived'}
                    >
                        Schedule target change
                    </Button>
                </>
            }
        >
            <form
                id={formId}
                onSubmit={handleSubmit(handleValidSubmit)}
                noValidate
                className="space-y-4"
            >
                <div className="rounded-xl border border-border bg-surface-muted/45 p-3.5">
                    <p className="text-xs font-medium text-muted-foreground">
                        Current active target
                    </p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                        {formatDecimalString(habit.current_target.amount)}{' '}
                        {habit.unit} ·{' '}
                        {formatFrequencyLabel(habit.current_target.period)}
                    </p>
                </div>

                {submitError ? (
                    <InlineAlert
                        tone={versionConflict ? 'warning' : 'error'}
                        title={
                            versionConflict
                                ? 'Habit updated in another session'
                                : 'Could not schedule target change'
                        }
                        description={submitError.message}
                        action={
                            versionConflict ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={handleReloadLatestClick}
                                    loading={reloadingVersion}
                                >
                                    <RefreshCw
                                        className="h-3.5 w-3.5 shrink-0"
                                        strokeWidth={ICON_STROKE}
                                        aria-hidden="true"
                                    />
                                    <span>Reload latest version</span>
                                </Button>
                            ) : undefined
                        }
                    />
                ) : null}

                <div className="space-y-1.5">
                    <Label htmlFor={amountInputId} required>
                        New target amount
                    </Label>
                    <div className="flex items-center gap-2.5">
                        <Input
                            id={amountInputId}
                            type="text"
                            inputMode={
                                habit.allows_decimal ? 'decimal' : 'numeric'
                            }
                            autoComplete="off"
                            disabled={isSubmitting}
                            invalid={Boolean(errors.amount)}
                            aria-required="true"
                            aria-describedby={
                                errors.amount
                                    ? `${amountErrorId} ${amountHintId}`
                                    : amountHintId
                            }
                            className="max-w-44 tabular-nums"
                            {...register('amount')}
                        />
                        <span className="text-sm font-medium text-muted-foreground">
                            {habit.unit}
                        </span>
                    </div>
                    <p
                        id={amountHintId}
                        className="text-xs text-muted-foreground"
                    >
                        {habit.allows_decimal
                            ? 'Positive number with up to 3 decimal places.'
                            : 'Positive whole number required for this measurement unit.'}
                    </p>
                    <FormFieldError
                        id={amountErrorId}
                        message={errors.amount?.message}
                    />
                </div>

                <div className="space-y-2">
                    <Label required>Tracking frequency</Label>
                    <SegmentedControl<TrackingFrequency>
                        ariaLabel="New tracking frequency"
                        value={watchedPeriod}
                        onValueChange={(nextPeriod) => {
                            if (isSubmitting) return;
                            setValue('period', nextPeriod, {
                                shouldDirty: true,
                                shouldValidate: true,
                            });
                        }}
                        options={FREQUENCY_OPTIONS.map((option) => ({
                            ...option,
                            disabled: isSubmitting,
                        }))}
                    />
                    <FormFieldError message={errors.period?.message} />
                </div>

                <TargetTransitionNotice
                    currentTarget={habit.current_target}
                    pendingTarget={habit.pending_target}
                    nextPeriod={watchedPeriod}
                    nextAmount={watchedAmount}
                />
            </form>
        </Dialog>
    );
}
