import { ArrowDown, ArrowUp, RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ErrorState } from '@/components/common/ErrorState';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import {
    useHabitOrderData,
    useReorderHabitsMutation,
} from '@/features/habits/hooks/useHabitOrder';
import type {
    ActionDevOutcome,
    Habit,
} from '@/features/habits/types/habit.types';
import { useTheme } from '@/hooks/useTheme';
import { normalizeApiError, type NormalizedApiError } from '@/lib/api/errors';
import { getHabitCardTheme } from '@/lib/color/habit-color';
import {
    formatDecimalString,
    formatFrequencyLabel,
} from '@/lib/format/numbers';
import { getHabitIcon, ICON_STROKE } from '@/lib/icons/habit-icons';

export interface HabitOrderDialogProps {
    open: boolean;
    onClose: () => void;
    simulateOutcome?: ActionDevOutcome;
}

export function HabitOrderDialog({
    open,
    onClose,
    simulateOutcome,
}: HabitOrderDialogProps) {
    const { isDark } = useTheme();
    const { notify } = useToast();
    const {
        habits,
        userVersion,
        isLoading,
        isFetching,
        isError,
        error,
        refetchAll,
    } = useHabitOrderData(open);
    const reorderMutation = useReorderHabitsMutation();

    const [orderedHabits, setOrderedHabits] = useState<Habit[]>([]);
    const [submitError, setSubmitError] = useState<NormalizedApiError | null>(
        null,
    );
    const [versionConflict, setVersionConflict] = useState(false);
    const inFlightRef = useRef(false);

    useEffect(() => {
        if (!open) return;
        setOrderedHabits(habits);
    }, [open, habits]);

    useEffect(() => {
        if (!open) return;
        setSubmitError(null);
        setVersionConflict(false);
    }, [open]);

    const moveItem = (index: number, direction: -1 | 1) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= orderedHabits.length) return;
        setOrderedHabits((prev) => {
            const next = [...prev];
            const current = next[index];
            const swapWith = next[targetIndex];
            if (!current || !swapWith) return prev;
            next[index] = swapWith;
            next[targetIndex] = current;
            return next;
        });
    };

    const hasOrderChanged =
        orderedHabits.length === habits.length &&
        orderedHabits.some((habit, index) => habit.id !== habits[index]?.id);

    const handleSave = async () => {
        if (inFlightRef.current || userVersion === null) return;
        if (!hasOrderChanged) {
            onClose();
            return;
        }

        inFlightRef.current = true;
        setSubmitError(null);
        setVersionConflict(false);

        try {
            await reorderMutation.mutateAsync({
                payload: {
                    habit_ids: orderedHabits.map((habit) => habit.id),
                    version: userVersion,
                },
                simulateOutcome: import.meta.env.DEV
                    ? simulateOutcome
                    : undefined,
            });

            notify('Saved dashboard habit order.', 'success');
            onClose();
        } catch (rawError) {
            const normalized = normalizeApiError(rawError);
            setSubmitError(normalized);
            if (normalized.code === 'VERSION_CONFLICT') {
                setVersionConflict(true);
            }
        } finally {
            inFlightRef.current = false;
        }
    };

    const handleReloadLatest = async () => {
        await refetchAll();
        setVersionConflict(false);
        setSubmitError(null);
        notify('Reloaded the latest habit order.', 'info');
    };

    return (
        <Dialog
            open={open}
            onClose={() => {
                if (!reorderMutation.isPending) {
                    onClose();
                }
            }}
            title="Reorder active habits"
            description="Arrange the display sequence for your dashboard using the move controls."
            className="max-w-lg"
            footer={
                <>
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={reorderMutation.isPending}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSave}
                        loading={reorderMutation.isPending}
                        disabled={
                            isLoading ||
                            isError ||
                            userVersion === null ||
                            orderedHabits.length === 0
                        }
                    >
                        Save order
                    </Button>
                </>
            }
        >
            <div className="space-y-4">
                {submitError ? (
                    <InlineAlert
                        tone={versionConflict ? 'warning' : 'error'}
                        title={
                            versionConflict
                                ? 'Habit order changed elsewhere'
                                : 'Could not save order'
                        }
                        description={submitError.message}
                        action={
                            versionConflict ? (
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={handleReloadLatest}
                                    loading={isFetching}
                                >
                                    <RefreshCw
                                        className="h-3.5 w-3.5 shrink-0"
                                        strokeWidth={ICON_STROKE}
                                        aria-hidden="true"
                                    />
                                    <span>Reload latest order</span>
                                </Button>
                            ) : undefined
                        }
                    />
                ) : null}

                {isLoading ? (
                    <div className="space-y-2.5">
                        <Skeleton className="h-16 rounded-xl" />
                        <Skeleton className="h-16 rounded-xl" />
                        <Skeleton className="h-16 rounded-xl" />
                    </div>
                ) : isError ? (
                    <ErrorState
                        title="Unable to load active habits"
                        description={
                            error
                                ? normalizeApiError(error).message
                                : 'Please try loading your active habits again.'
                        }
                        onRetry={() => {
                            void refetchAll();
                        }}
                        retrying={isFetching}
                    />
                ) : orderedHabits.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        You do not have any active habits to reorder right now.
                    </p>
                ) : (
                    <ol aria-label="Active habit order" className="space-y-2.5">
                        {orderedHabits.map((habit, index) => {
                            const theme = getHabitCardTheme(
                                habit.color,
                                25,
                                isDark,
                            );
                            const HabitIcon = getHabitIcon(habit.icon);
                            const isFirst = index === 0;
                            const isLast = index === orderedHabits.length - 1;

                            return (
                                <li
                                    key={habit.id}
                                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-muted/35 p-3"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span className="w-5 shrink-0 text-center text-xs font-semibold tabular-nums text-muted-foreground">
                                            {index + 1}
                                        </span>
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
                                                className="h-4 w-4"
                                                strokeWidth={ICON_STROKE}
                                            />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-foreground">
                                                {habit.name}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground tabular-nums">
                                                {formatDecimalString(
                                                    habit.current_target.amount,
                                                )}{' '}
                                                {habit.unit} ·{' '}
                                                {formatFrequencyLabel(
                                                    habit.current_target.period,
                                                )}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-1.5">
                                        <IconButton
                                            aria-label={`Move ${habit.name} up`}
                                            size="sm"
                                            variant="outline"
                                            disabled={
                                                isFirst ||
                                                reorderMutation.isPending
                                            }
                                            onClick={() => moveItem(index, -1)}
                                        >
                                            <ArrowUp
                                                className="h-4 w-4"
                                                strokeWidth={ICON_STROKE}
                                                aria-hidden="true"
                                            />
                                        </IconButton>
                                        <IconButton
                                            aria-label={`Move ${habit.name} down`}
                                            size="sm"
                                            variant="outline"
                                            disabled={
                                                isLast ||
                                                reorderMutation.isPending
                                            }
                                            onClick={() => moveItem(index, 1)}
                                        >
                                            <ArrowDown
                                                className="h-4 w-4"
                                                strokeWidth={ICON_STROKE}
                                                aria-hidden="true"
                                            />
                                        </IconButton>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </div>
        </Dialog>
    );
}
