import { Lock } from 'lucide-react';
import { useId, useState } from 'react';
import { ErrorState } from '@/components/common/ErrorState';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ActivityConflictDialog } from '@/features/entries/components/ActivityConflictDialog';
import { ActivityNoteField } from '@/features/entries/components/ActivityNoteField';
import { ActivityTimestampPicker } from '@/features/entries/components/ActivityTimestampPicker';
import { AmountInput } from '@/features/entries/components/AmountInput';
import { AmountShortcuts } from '@/features/entries/components/AmountShortcuts';
import { ArchivedActivityNotice } from '@/features/entries/components/ArchivedActivityNotice';
import { UnusualAmountDialog } from '@/features/entries/components/UnusualAmountDialog';
import { useEditActivity } from '@/features/entries/hooks/useEditActivity';
import type {
    ActivityHabitContext,
    Entry,
    EntryEditDevOutcome,
} from '@/features/entries/types/entry.types';
import { useTheme } from '@/hooks/useTheme';
import { getHabitCardTheme } from '@/lib/color/habit-color';
import { formatShortDate } from '@/lib/format/dates';
import {
    formatDecimalString,
    formatFrequencyLabel,
} from '@/lib/format/numbers';
import { getHabitIcon, ICON_STROKE } from '@/lib/icons/habit-icons';

const EDIT_DEV_OUTCOMES: readonly {
    value: EntryEditDevOutcome;
    label: string;
}[] = [
    { value: 'success', label: 'Success (200 Updated)' },
    { value: 'version_conflict', label: '409 Version conflict' },
    { value: 'habit_archived', label: '409 Habit archived' },
    { value: 'validation_precision', label: '422 Precision error' },
    { value: 'future_activity', label: '422 Future activity' },
    { value: 'before_habit_start', label: '422 Before start' },
    { value: 'during_archival', label: '422 During archival' },
    { value: 'rate_limited', label: '429 Rate limited' },
    { value: 'uncertain_network', label: 'Network error (uncertain)' },
    { value: 'uncertain_server', label: '503 timeout (uncertain)' },
    { value: 'post_save_refresh_error', label: 'Saved + refresh failed' },
] as const;

export interface EditActivityDialogProps {
    open: boolean;
    entryId: number | null;
    initialEntry?: Entry | null;
    habitContext: ActivityHabitContext | null;
    timezone: string;
    onClose: () => void;
    onSuccess?: (result: { entry: Entry; refreshFailed: boolean }) => void;
}

export function EditActivityDialog({
    open,
    entryId,
    initialEntry = null,
    habitContext,
    timezone,
    onClose,
    onSuccess,
}: EditActivityDialogProps) {
    const formId = useId();
    const devSelectId = useId();
    const { isDark } = useTheme();
    const [devOutcome, setDevOutcome] =
        useState<EntryEditDevOutcome>('success');

    const controller = useEditActivity({
        open,
        entryId,
        initialEntry,
        habitContext,
        timezone,
        simulateOutcome: import.meta.env.DEV ? devOutcome : undefined,
        onSuccess,
        onClose,
    });

    const habit = controller.habit;
    const theme = getHabitCardTheme(habit?.color ?? '#3B82F6', 100, isDark);
    const HabitIcon = getHabitIcon(habit?.icon ?? 'sparkles');
    const unit = habit?.unit ?? '';
    const isLocked =
        controller.isPending ||
        controller.isArchived ||
        controller.submitError?.code === 'HABIT_ARCHIVED' ||
        controller.isUncertain;

    const footer =
        controller.entry && !controller.loadError ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                    {controller.hasChanges
                        ? 'Unsaved edits'
                        : 'Modify amount, date/time, or note to save.'}
                </p>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={controller.isPending}
                        onClick={controller.handleRequestClose}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        form={formId}
                        variant="primary"
                        loading={controller.isPending}
                        disabled={!controller.hasChanges || isLocked}
                    >
                        Save changes
                    </Button>
                </div>
            </div>
        ) : undefined;

    return (
        <>
            <BottomSheet
                open={open}
                onClose={controller.handleRequestClose}
                title="Edit activity"
                description={
                    habit
                        ? `Correct this ${habit.name} entry in ${habit.unit}.`
                        : 'Update the recorded amount, timing, or note.'
                }
                footer={footer}
            >
                {controller.isLoadingDetails && !controller.entry ? (
                    <div
                        aria-label="Loading activity editor"
                        aria-busy="true"
                        className="space-y-4"
                    >
                        <Skeleton className="h-16 rounded-2xl" />
                        <Skeleton className="h-14 rounded-xl" />
                        <Skeleton className="h-28 rounded-xl" />
                    </div>
                ) : controller.loadError ? (
                    <ErrorState
                        title="Unable to load activity"
                        description={controller.loadError.message}
                        onRetry={() => {
                            void controller.refetchDetails();
                        }}
                    />
                ) : controller.entry && habit ? (
                    <form
                        id={formId}
                        onSubmit={controller.onSubmit}
                        noValidate
                        className="space-y-4"
                    >
                        <section
                            aria-label="Read-only habit and measurement unit"
                            className="flex items-start justify-between gap-3 rounded-2xl border p-3.5"
                            style={{
                                backgroundColor: theme.surfaceBg,
                                borderColor: theme.borderColor,
                            }}
                        >
                            <div className="flex min-w-0 items-center gap-3">
                                <span
                                    aria-hidden="true"
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                                    style={{
                                        backgroundColor: theme.iconBg,
                                        color: theme.iconColor,
                                        borderColor: theme.borderColor,
                                    }}
                                >
                                    <HabitIcon
                                        className="h-4.5 w-4.5"
                                        strokeWidth={ICON_STROKE}
                                    />
                                </span>
                                <div className="min-w-0">
                                    <p
                                        className="truncate text-sm font-semibold"
                                        style={{ color: theme.foreground }}
                                    >
                                        {habit.name}
                                    </p>
                                    <p
                                        className="text-xs"
                                        style={{
                                            color: theme.mutedForeground,
                                        }}
                                    >
                                        Unit locked to{' '}
                                        <span className="font-medium">
                                            {habit.unit}
                                        </span>
                                    </p>
                                </div>
                            </div>
                            <Lock
                                className="mt-0.5 h-4 w-4 shrink-0"
                                style={{ color: theme.mutedForeground }}
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                        </section>

                        <p className="text-xs leading-relaxed text-muted-foreground">
                            Habit and unit cannot be changed after an activity
                            is recorded. Saving updates progress, streaks, and
                            periods for the chosen date.
                        </p>

                        {controller.isArchived ||
                        controller.submitError?.code === 'HABIT_ARCHIVED' ? (
                            <ArchivedActivityNotice habitId={habit.id} />
                        ) : null}

                        {controller.closeConfirmPending ? (
                            <InlineAlert
                                tone="warning"
                                title="Discard unsaved changes?"
                                description="Your edits to this activity have not been saved yet."
                                action={
                                    <div className="flex flex-wrap gap-2">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                controller.setCloseConfirmPending(
                                                    false,
                                                )
                                            }
                                        >
                                            Keep editing
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="destructive"
                                            onClick={controller.forceClose}
                                        >
                                            Discard changes
                                        </Button>
                                    </div>
                                }
                            />
                        ) : null}

                        {controller.isUncertain && controller.submitError ? (
                            <InlineAlert
                                tone="warning"
                                title="Update status is uncertain"
                                description={
                                    controller.uncertainMessage ??
                                    controller.submitError.message
                                }
                                action={
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        loading={controller.isPending}
                                        onClick={() =>
                                            void controller.reconcileUncertainEdit()
                                        }
                                    >
                                        Check saved entry
                                    </Button>
                                }
                            />
                        ) : controller.uncertainMessage &&
                          !controller.submitError ? (
                            <InlineAlert
                                tone="info"
                                title="Server check complete"
                                description={controller.uncertainMessage}
                            />
                        ) : null}

                        {controller.submitError &&
                        !controller.isUncertain &&
                        controller.submitError.code !== 'HABIT_ARCHIVED' &&
                        controller.submitError.code !== 'VERSION_CONFLICT' ? (
                            <InlineAlert
                                tone="error"
                                title="Could not update activity"
                                description={controller.submitError.message}
                            />
                        ) : null}

                        <AmountInput
                            value={controller.amountValue}
                            onChange={(next) =>
                                controller.form.setValue('amount', next, {
                                    shouldDirty: true,
                                    shouldValidate: true,
                                })
                            }
                            onBlur={() => {
                                void controller.form.trigger('amount');
                            }}
                            unit={unit}
                            allowsDecimal={controller.allowsDecimal}
                            disabled={isLocked}
                            error={controller.errors.amount?.message}
                            canStepMinus={controller.canStepMinus}
                            canStepPlus={controller.canStepPlus}
                            onStepMinus={() => controller.handleStepAmount(-1)}
                            onStepPlus={() => controller.handleStepAmount(1)}
                        />

                        <AmountShortcuts
                            unit={unit}
                            allowsDecimal={controller.allowsDecimal}
                            targetAmount={controller.applicableTarget?.amount}
                            isInsideCurrentPeriod={false}
                            currentAmount={controller.amountValue}
                            disabled={isLocked}
                            onSelect={controller.handleSelectShortcut}
                        />

                        {controller.applicableTarget &&
                        controller.selectedPerformedAtIso ? (
                            <p className="text-xs tabular-nums text-muted-foreground">
                                Applicable target on{' '}
                                {formatShortDate(
                                    controller.selectedPerformedAtIso,
                                    timezone,
                                    true,
                                )}
                                :{' '}
                                <span className="font-medium text-foreground">
                                    {formatDecimalString(
                                        controller.applicableTarget.amount,
                                    )}{' '}
                                    {unit} (
                                    {formatFrequencyLabel(
                                        controller.applicableTarget.period,
                                    ).toLowerCase()}
                                    )
                                </span>
                            </p>
                        ) : null}

                        <ActivityTimestampPicker
                            mode="earlier"
                            onModeChange={() => undefined}
                            hideModeToggle
                            date={controller.performedDate}
                            onDateChange={(nextDate) =>
                                controller.form.setValue(
                                    'performedDate',
                                    nextDate,
                                    {
                                        shouldDirty: true,
                                        shouldValidate: true,
                                    },
                                )
                            }
                            time={controller.performedTime}
                            onTimeChange={(nextTime) =>
                                controller.form.setValue(
                                    'performedTime',
                                    nextTime,
                                    {
                                        shouldDirty: true,
                                        shouldValidate: true,
                                    },
                                )
                            }
                            ambiguousOffsetChoice={
                                controller.ambiguousOffsetChoice
                            }
                            onAmbiguousOffsetChoiceChange={(choice) =>
                                controller.form.setValue(
                                    'ambiguousOffsetChoice',
                                    choice,
                                    {
                                        shouldDirty: true,
                                        shouldValidate: true,
                                    },
                                )
                            }
                            timezone={timezone}
                            disabled={isLocked}
                            dateError={controller.errors.performedDate?.message}
                            timeError={controller.errors.performedTime?.message}
                        />

                        <ActivityNoteField
                            expanded={controller.noteExpanded}
                            onExpandedChange={controller.setNoteExpanded}
                            value={controller.noteValue}
                            onChange={(nextNote) =>
                                controller.form.setValue('note', nextNote, {
                                    shouldDirty: true,
                                    shouldValidate: true,
                                })
                            }
                            onBlur={() => {
                                void controller.form.trigger('note');
                            }}
                            disabled={isLocked}
                            error={controller.errors.note?.message}
                        />

                        {import.meta.env.DEV ? (
                            <div className="rounded-xl border border-dashed border-border bg-surface-muted/35 p-3">
                                <label
                                    htmlFor={devSelectId}
                                    className="block text-xs font-medium text-muted-foreground"
                                >
                                    Dev edit outcome preview
                                </label>
                                <select
                                    id={devSelectId}
                                    value={devOutcome}
                                    onChange={(event) =>
                                        setDevOutcome(
                                            event.target
                                                .value as EntryEditDevOutcome,
                                        )
                                    }
                                    className="mt-1.5 min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground"
                                >
                                    {EDIT_DEV_OUTCOMES.map((item) => (
                                        <option
                                            key={item.value}
                                            value={item.value}
                                        >
                                            {item.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        ) : null}
                    </form>
                ) : null}
            </BottomSheet>

            {habit ? (
                <UnusualAmountDialog
                    open={controller.unusualConfirmOpen}
                    habitName={habit.name}
                    unit={unit}
                    enteredAmount={
                        controller.amountValidation.ok
                            ? controller.amountValidation.normalized
                            : controller.amountValue
                    }
                    applicableTarget={
                        controller.pendingConfirmTarget ??
                        controller.applicableTarget
                    }
                    isSubmitting={controller.isPending}
                    confirmLabel={`Save ${formatDecimalString(
                        controller.amountValidation.ok
                            ? controller.amountValidation.normalized
                            : controller.amountValue,
                    )} ${unit} anyway`}
                    onConfirm={() => void controller.confirmUnusualAmount()}
                    onCancel={controller.cancelUnusualAmount}
                />
            ) : null}

            <ActivityConflictDialog
                open={Boolean(controller.conflictState)}
                conflict={controller.conflictState}
                unit={unit}
                timezone={timezone}
                isReloading={controller.isLoadingDetails}
                onReloadLatest={() =>
                    void controller.reloadLatestFromConflict()
                }
                onDiscard={() => {
                    controller.setConflictState(null);
                    onClose();
                }}
            />
        </>
    );
}
