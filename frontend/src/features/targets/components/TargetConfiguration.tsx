import { ArrowRight, CalendarClock } from 'lucide-react';
import { useId } from 'react';
import type {
    FieldErrors,
    UseFormRegister,
    UseFormSetValue,
    UseFormWatch,
} from 'react-hook-form';
import { Link } from 'react-router';
import { FormFieldError } from '@/components/feedback/FormFieldError';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { MeasurementLockNotice } from '@/features/habits/components/MeasurementLockNotice';
import { MeasurementUnitSelector } from '@/features/habits/components/MeasurementUnitSelector';
import type { HabitFormValues } from '@/features/habits/schemas/habitForm.schema';
import type {
    Habit,
    TrackingFrequency,
} from '@/features/habits/types/habit.types';
import {
    formatDecimalString,
    formatFrequencyLabel,
} from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import {
    findPredefinedUnit,
    formatTargetPeriodAdverb,
} from '@/lib/measurement/units';

export interface TargetConfigurationProps {
    mode: 'create' | 'edit';
    habit?: Habit;
    register: UseFormRegister<HabitFormValues>;
    watch: UseFormWatch<HabitFormValues>;
    setValue: UseFormSetValue<HabitFormValues>;
    errors: FieldErrors<HabitFormValues>;
    onPrecisionChanged?: () => void;
    disabled?: boolean;
}

const FREQUENCY_OPTIONS: readonly {
    value: TrackingFrequency;
    label: string;
}[] = [
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' },
] as const;

function getFrequencyGuidance(period: TrackingFrequency): string {
    switch (period) {
        case 'daily':
            return 'Target applies to each calendar day in your tracking timezone.';
        case 'weekly':
            return 'Target applies to each calendar week, beginning on Monday.';
        case 'monthly':
            return 'Target applies to each calendar month.';
    }
}

export function TargetConfiguration({
    mode,
    habit,
    register,
    watch,
    setValue,
    errors,
    onPrecisionChanged,
    disabled = false,
}: TargetConfigurationProps) {
    const sectionId = useId();
    const amountId = useId();
    const amountErrorId = useId();
    const amountHintId = useId();

    const habitName = (watch('name') ?? '').trim();
    const unitMode = watch('unitMode');
    const unit = watch('unit') ?? '';
    const allowsDecimal = watch('allows_decimal');
    const targetAmount = watch('targetAmount') ?? '';
    const targetPeriod = watch('targetPeriod');

    const predefined = findPredefinedUnit(unit);
    const effectiveAllowsDecimal = predefined
        ? predefined.allowsDecimal
        : allowsDecimal;

    const unitLabel = unit.trim() || 'units';
    const cleanAmount = targetAmount.trim();
    const commitmentSummary =
        cleanAmount.length > 0 && unit.trim().length > 0
            ? habitName.length > 0
                ? `${habitName}: ${cleanAmount} ${unitLabel} ${formatTargetPeriodAdverb(targetPeriod)}.`
                : `${cleanAmount} ${unitLabel} ${formatTargetPeriodAdverb(targetPeriod)}.`
            : 'Choose a measurement unit, amount, and frequency to preview your commitment.';

    const handleUnitModeChange = (nextMode: 'predefined' | 'custom') => {
        if (nextMode === unitMode) return;
        setValue('unitMode', nextMode, { shouldDirty: true });
        if (nextMode === 'custom') {
            if (findPredefinedUnit(unit)) {
                setValue('unit', '', {
                    shouldDirty: true,
                    shouldValidate: true,
                });
            }
        } else {
            const firstPredefined = findPredefinedUnit(unit);
            if (firstPredefined) {
                setValue('allows_decimal', firstPredefined.allowsDecimal, {
                    shouldDirty: true,
                    shouldValidate: true,
                });
            } else {
                setValue('unit', '', {
                    shouldDirty: true,
                    shouldValidate: true,
                });
                setValue('allows_decimal', false, {
                    shouldDirty: true,
                    shouldValidate: true,
                });
            }
        }
        onPrecisionChanged?.();
    };

    const handlePredefinedSelect = (unitValue: string) => {
        const matched = findPredefinedUnit(unitValue);
        setValue('unitMode', 'predefined', { shouldDirty: true });
        setValue('unit', unitValue, {
            shouldDirty: true,
            shouldValidate: true,
        });
        if (matched) {
            setValue('allows_decimal', matched.allowsDecimal, {
                shouldDirty: true,
                shouldValidate: true,
            });
        }
        onPrecisionChanged?.();
    };

    const handleCustomUnitChange = (unitName: string) => {
        setValue('unit', unitName, {
            shouldDirty: true,
            shouldValidate: true,
        });
    };

    const handleAllowsDecimalChange = (nextAllowsDecimal: boolean) => {
        setValue('allows_decimal', nextAllowsDecimal, {
            shouldDirty: true,
            shouldValidate: true,
        });
        onPrecisionChanged?.();
    };

    if (mode === 'edit' && habit) {
        return (
            <section
                aria-labelledby={`${sectionId}-heading`}
                className="space-y-5"
            >
                <div className="space-y-1">
                    <h2
                        id={`${sectionId}-heading`}
                        className="text-lg font-semibold tracking-tight text-foreground"
                    >
                        Measurement &amp; target
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        Measurement rules protect historical consistency; target
                        changes are scheduled separately.
                    </p>
                </div>

                {habit.unit_locked ? (
                    <MeasurementLockNotice
                        unit={habit.unit}
                        allowsDecimal={habit.allows_decimal}
                    />
                ) : (
                    <div className="space-y-3">
                        <MeasurementUnitSelector
                            unitMode={unitMode}
                            unit={unit}
                            allowsDecimal={allowsDecimal}
                            onUnitModeChange={handleUnitModeChange}
                            onPredefinedSelect={handlePredefinedSelect}
                            onCustomUnitChange={handleCustomUnitChange}
                            onAllowsDecimalChange={handleAllowsDecimalChange}
                            unitError={errors.unit?.message}
                            allowsDecimalError={errors.allows_decimal?.message}
                            disabled={disabled}
                        />
                        <p className="text-xs leading-relaxed text-muted-foreground">
                            No activity has been recorded yet, so this unit can
                            still be adjusted if supported by your account. It
                            will lock permanently after the first entry.
                        </p>
                    </div>
                )}

                <div className="space-y-3 rounded-xl border border-border bg-surface-muted/45 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground">
                                Current target
                            </p>
                            <p className="text-base font-semibold tabular-nums text-foreground">
                                {formatDecimalString(
                                    habit.current_target.amount,
                                )}{' '}
                                {habit.unit} ·{' '}
                                {formatFrequencyLabel(
                                    habit.current_target.period,
                                )}
                            </p>
                        </div>
                        <Link
                            to={`/habits/${habit.id}?tab=targets`}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground no-underline transition-colors hover:bg-surface-hover"
                        >
                            <span>Manage targets</span>
                            <ArrowRight
                                className="h-3.5 w-3.5 text-muted-foreground"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                        </Link>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                        Target changes are handled separately so past periods
                        keep their original goals. Schedule an upcoming
                        adjustment from the habit’s Targets tab.
                    </p>
                </div>

                {habit.pending_target ? (
                    <InlineAlert
                        tone="info"
                        title={`Pending target change: ${formatDecimalString(habit.pending_target.amount)} ${habit.unit} (${formatFrequencyLabel(habit.pending_target.period)})`}
                        description={`Scheduled to take effect starting ${new Date(habit.pending_target.effective_from).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}.`}
                        action={
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                                <CalendarClock
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                />
                                Current target remains active until the next
                                period boundary.
                            </span>
                        }
                    />
                ) : null}
            </section>
        );
    }

    return (
        <section aria-labelledby={`${sectionId}-heading`} className="space-y-5">
            <div className="space-y-1">
                <h2
                    id={`${sectionId}-heading`}
                    className="text-lg font-semibold tracking-tight text-foreground"
                >
                    Set your target
                </h2>
                <p className="text-sm text-muted-foreground">
                    Choose how you measure progress and how often you aim to
                    complete it.
                </p>
            </div>

            <MeasurementUnitSelector
                unitMode={unitMode}
                unit={unit}
                allowsDecimal={allowsDecimal}
                onUnitModeChange={handleUnitModeChange}
                onPredefinedSelect={handlePredefinedSelect}
                onCustomUnitChange={handleCustomUnitChange}
                onAllowsDecimalChange={handleAllowsDecimalChange}
                unitError={errors.unit?.message}
                allowsDecimalError={errors.allows_decimal?.message}
                disabled={disabled}
            />

            <div className="space-y-1.5">
                <Label htmlFor={amountId} required>
                    Target amount
                </Label>
                <div className="flex items-center gap-2.5">
                    <Input
                        id={amountId}
                        type="text"
                        inputMode={
                            effectiveAllowsDecimal ? 'decimal' : 'numeric'
                        }
                        autoComplete="off"
                        disabled={disabled}
                        invalid={Boolean(errors.targetAmount)}
                        aria-required="true"
                        aria-describedby={
                            errors.targetAmount
                                ? `${amountErrorId} ${amountHintId}`
                                : amountHintId
                        }
                        placeholder={
                            effectiveAllowsDecimal ? 'e.g. 1.5' : 'e.g. 10'
                        }
                        className="max-w-48 tabular-nums"
                        {...register('targetAmount')}
                    />
                    {unit.trim().length > 0 ? (
                        <span className="text-sm font-medium text-muted-foreground">
                            {unit.trim()}
                        </span>
                    ) : null}
                </div>
                <p id={amountHintId} className="text-xs text-muted-foreground">
                    {effectiveAllowsDecimal
                        ? 'Enter a positive number with up to 3 decimal places.'
                        : 'Enter a positive whole number.'}
                </p>
                <FormFieldError
                    id={amountErrorId}
                    message={errors.targetAmount?.message}
                />
            </div>

            <div className="space-y-2">
                <Label required>Tracking frequency</Label>
                <div>
                    <SegmentedControl<TrackingFrequency>
                        ariaLabel="Tracking frequency"
                        value={targetPeriod}
                        onValueChange={(nextPeriod) => {
                            if (disabled) return;
                            setValue('targetPeriod', nextPeriod, {
                                shouldDirty: true,
                                shouldValidate: true,
                            });
                        }}
                        options={FREQUENCY_OPTIONS.map((option) => ({
                            ...option,
                            disabled,
                        }))}
                    />
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                    {getFrequencyGuidance(targetPeriod)}
                </p>
                <FormFieldError message={errors.targetPeriod?.message} />
            </div>

            <div className="space-y-2 rounded-xl border border-border bg-surface-muted/50 p-4">
                <p className="text-xs font-medium text-muted-foreground">
                    Commitment summary
                </p>
                <p className="text-sm font-semibold leading-snug text-foreground">
                    {commitmentSummary}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                    You can start immediately. If you begin partway through a
                    tracking period, that initial period may not count toward
                    your streaks or consistency statistics.
                </p>
            </div>
        </section>
    );
}
