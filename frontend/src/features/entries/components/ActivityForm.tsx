import { useId } from 'react';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Button } from '@/components/ui/Button';
import { ActivityContextSummary } from '@/features/entries/components/ActivityContextSummary';
import { ActivityNoteField } from '@/features/entries/components/ActivityNoteField';
import { ActivityTimestampPicker } from '@/features/entries/components/ActivityTimestampPicker';
import { AmountInput } from '@/features/entries/components/AmountInput';
import { AmountShortcuts } from '@/features/entries/components/AmountShortcuts';
import { SubmissionErrorState } from '@/features/entries/components/SubmissionErrorState';
import type { useActivityForm } from '@/features/entries/hooks/useActivityForm';
import type {
    ActivityRegistrationDevOutcome,
    QuickLogHabitTargetContext,
} from '@/features/entries/types/entry.types';

const DEV_OUTCOMES: readonly {
    value: ActivityRegistrationDevOutcome;
    label: string;
}[] = [
    { value: 'success', label: 'Success (201 Created)' },
    { value: 'uncertain_network', label: 'Network error (uncertain)' },
    { value: 'uncertain_server', label: '503 timeout (uncertain)' },
    { value: 'idempotency_replay', label: 'Idempotency replay (200)' },
    { value: 'idempotency_conflict', label: '409 Key conflict' },
    { value: 'processed_resource_deleted', label: '410 Entry deleted' },
    { value: 'habit_archived', label: '409 Habit archived' },
    { value: 'validation_precision', label: '422 Precision error' },
    { value: 'future_activity', label: '422 Future activity' },
    { value: 'before_habit_start', label: '422 Before start' },
    { value: 'during_archival', label: '422 During archival' },
    { value: 'rate_limited', label: '429 Rate limited' },
    { value: 'post_save_refresh_error', label: 'Saved + refresh failed' },
] as const;

export interface ActivityFormProps {
    formId: string;
    habit: QuickLogHabitTargetContext;
    timezone: string;
    controller: ReturnType<typeof useActivityForm>;
    devOutcome?: ActivityRegistrationDevOutcome;
    onDevOutcomeChange?: (outcome: ActivityRegistrationDevOutcome) => void;
    onRefreshHabit?: () => void;
}

export function ActivityForm({
    formId,
    habit,
    timezone,
    controller,
    devOutcome = 'success',
    onDevOutcomeChange,
    onRefreshHabit,
}: ActivityFormProps) {
    const devSelectId = useId();
    const {
        form: { setValue, trigger },
        errors,
        allowsDecimal,
        applicableTarget,
        isLoadingHistoricalTarget,
        selectedPerformedAtIso,
        timestampMode,
        amountValue,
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
        onSubmit,
        registration,
        handleRetrySameRequest,
        isArchived,
    } = controller;

    const isLocked =
        registration.isPending || registration.hasUncertainIntent || isArchived;

    const isInsideCurrentPeriod = (() => {
        if (timestampMode === 'now') return true;
        if (!habit.period || !selectedPerformedAtIso) return false;
        const instantMs = Date.parse(selectedPerformedAtIso);
        const startMs = Date.parse(habit.period.starts_at);
        const endMs = Date.parse(habit.period.ends_at);
        return (
            Number.isFinite(instantMs) &&
            Number.isFinite(startMs) &&
            Number.isFinite(endMs) &&
            instantMs >= startMs &&
            instantMs < endMs
        );
    })();

    return (
        <form id={formId} onSubmit={onSubmit} noValidate className="space-y-4">
            <ActivityContextSummary
                habit={habit}
                timezone={timezone}
                timestampMode={timestampMode}
                selectedPerformedAtIso={selectedPerformedAtIso}
                applicableTarget={applicableTarget}
                isLoadingHistoricalTarget={isLoadingHistoricalTarget}
                isInsideCurrentPeriod={isInsideCurrentPeriod}
            />

            {isArchived ? (
                <InlineAlert
                    tone="info"
                    title="Habit is archived"
                    description="Restore this habit before logging new activity."
                />
            ) : null}

            {controller.closeConfirmPending ? (
                <InlineAlert
                    tone="warning"
                    title="Unsaved request status is uncertain"
                    description="Closing now abandons this retry key. If the server already saved your entry, it will appear in your history."
                    action={
                        <div className="flex flex-wrap gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                    controller.setCloseConfirmPending(false)
                                }
                            >
                                Keep open
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                onClick={controller.forceClose}
                            >
                                Discard &amp; close
                            </Button>
                        </div>
                    }
                />
            ) : null}

            {registration.error ? (
                <SubmissionErrorState
                    habitId={habit.id}
                    error={registration.error}
                    isRetrying={registration.isPending}
                    onRetrySameRequest={() => void handleRetrySameRequest()}
                    onDiscardIntent={registration.discardPendingIntent}
                    onRefreshHabit={onRefreshHabit}
                />
            ) : null}

            <AmountInput
                value={amountValue}
                onChange={(next) =>
                    setValue('amount', next, {
                        shouldDirty: true,
                        shouldValidate: true,
                    })
                }
                onBlur={() => {
                    void trigger('amount');
                }}
                unit={habit.unit}
                allowsDecimal={allowsDecimal}
                disabled={isLocked}
                error={errors.amount?.message}
                canStepMinus={canStepMinus}
                canStepPlus={canStepPlus}
                onStepMinus={() => handleStepAmount(-1)}
                onStepPlus={() => handleStepAmount(1)}
            />

            <AmountShortcuts
                unit={habit.unit}
                allowsDecimal={allowsDecimal}
                targetAmount={applicableTarget?.amount ?? habit.target?.amount}
                remainingAmount={habit.progress?.remaining}
                isInsideCurrentPeriod={isInsideCurrentPeriod}
                currentAmount={amountValue}
                disabled={isLocked}
                onSelect={handleSelectShortcut}
            />

            <ActivityTimestampPicker
                mode={timestampMode}
                onModeChange={(nextMode) =>
                    setValue('timestampMode', nextMode, {
                        shouldDirty: true,
                        shouldValidate: true,
                    })
                }
                date={performedDate}
                onDateChange={(nextDate) =>
                    setValue('performedDate', nextDate, {
                        shouldDirty: true,
                        shouldValidate: true,
                    })
                }
                time={performedTime}
                onTimeChange={(nextTime) =>
                    setValue('performedTime', nextTime, {
                        shouldDirty: true,
                        shouldValidate: true,
                    })
                }
                ambiguousOffsetChoice={ambiguousOffsetChoice}
                onAmbiguousOffsetChoiceChange={(choice) =>
                    setValue('ambiguousOffsetChoice', choice, {
                        shouldDirty: true,
                        shouldValidate: true,
                    })
                }
                timezone={timezone}
                disabled={isLocked}
                dateError={errors.performedDate?.message}
                timeError={errors.performedTime?.message}
            />

            <ActivityNoteField
                expanded={noteExpanded}
                onExpandedChange={setNoteExpanded}
                value={noteValue}
                onChange={(nextNote) =>
                    setValue('note', nextNote, {
                        shouldDirty: true,
                        shouldValidate: true,
                    })
                }
                onBlur={() => {
                    void trigger('note');
                }}
                disabled={isLocked}
                error={errors.note?.message}
            />

            {import.meta.env.DEV && onDevOutcomeChange ? (
                <div className="rounded-xl border border-dashed border-border bg-surface-muted/35 p-3">
                    <label
                        htmlFor={devSelectId}
                        className="block text-xs font-medium text-muted-foreground"
                    >
                        Dev submission outcome preview
                    </label>
                    <select
                        id={devSelectId}
                        value={devOutcome}
                        onChange={(event) =>
                            onDevOutcomeChange(
                                event.target
                                    .value as ActivityRegistrationDevOutcome,
                            )
                        }
                        className="mt-1.5 min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground"
                    >
                        {DEV_OUTCOMES.map((item) => (
                            <option key={item.value} value={item.value}>
                                {item.label}
                            </option>
                        ))}
                    </select>
                </div>
            ) : null}
        </form>
    );
}
