import { useId, useState } from 'react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { ActivityForm } from '@/features/entries/components/ActivityForm';
import { ActivitySuccessFeedback } from '@/features/entries/components/ActivitySuccessFeedback';
import { UnusualAmountDialog } from '@/features/entries/components/UnusualAmountDialog';
import { useActivityForm } from '@/features/entries/hooks/useActivityForm';
import type {
    ActivityRegistrationDevOutcome,
    QuickLogHabitTargetContext,
} from '@/features/entries/types/entry.types';
import type { HabitDetailsDevScenario } from '@/features/habits/types/habit.types';

export interface QuickLogSheetProps {
    open: boolean;
    habit: QuickLogHabitTargetContext | null;
    timezone: string;
    previewScenario?: HabitDetailsDevScenario;
    onHabitUpdated?: () => Promise<unknown> | void;
    onClose: () => void;
}

export function QuickLogSheet({
    open,
    habit,
    timezone,
    previewScenario,
    onHabitUpdated,
    onClose,
}: QuickLogSheetProps) {
    const formId = useId();
    const [devOutcome, setDevOutcome] =
        useState<ActivityRegistrationDevOutcome>('success');

    const controller = useActivityForm({
        open,
        habit,
        timezone,
        previewScenario,
        simulateOutcome: import.meta.env.DEV ? devOutcome : undefined,
        onHabitUpdated,
        onClose,
    });

    if (!habit) {
        return null;
    }

    const isConfirmed =
        controller.registration.status === 'confirmed' &&
        controller.registration.confirmed !== null;

    const footer = isConfirmed ? null : (
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
                type="button"
                variant="outline"
                disabled={controller.registration.isPending}
                onClick={controller.handleRequestClose}
            >
                Cancel
            </Button>
            <Button
                type="submit"
                form={formId}
                variant="primary"
                loading={controller.registration.isPending}
                disabled={
                    controller.isArchived ||
                    controller.registration.hasUncertainIntent
                }
            >
                Log activity
            </Button>
        </div>
    );

    return (
        <>
            <BottomSheet
                open={open}
                onClose={controller.handleRequestClose}
                title={`Quick log · ${habit.name}`}
                description={`Record progress in ${habit.unit}.`}
                footer={footer}
            >
                {isConfirmed && controller.registration.confirmed ? (
                    <ActivitySuccessFeedback
                        result={controller.registration.confirmed}
                        habitName={habit.name}
                        unit={habit.unit}
                        timezone={timezone}
                        isRefreshingProgress={
                            controller.registration.isRefreshingProgress
                        }
                        onRetryRefresh={() =>
                            void controller.registration.retryPostSaveRefresh()
                        }
                        onLogAnother={controller.handleLogAnother}
                        onDone={controller.handleRequestClose}
                    />
                ) : (
                    <ActivityForm
                        formId={formId}
                        habit={habit}
                        timezone={timezone}
                        controller={controller}
                        devOutcome={devOutcome}
                        onDevOutcomeChange={setDevOutcome}
                        onRefreshHabit={() => {
                            void onHabitUpdated?.();
                        }}
                    />
                )}
            </BottomSheet>

            <UnusualAmountDialog
                open={controller.unusualConfirmOpen}
                habitName={habit.name}
                unit={habit.unit}
                enteredAmount={
                    controller.amountValidation.ok
                        ? controller.amountValidation.normalized
                        : controller.amountValue
                }
                applicableTarget={
                    controller.pendingConfirmTarget ??
                    controller.applicableTarget
                }
                isSubmitting={controller.registration.isPending}
                onConfirm={() => void controller.confirmUnusualAmount()}
                onCancel={controller.cancelUnusualAmount}
            />
        </>
    );
}
