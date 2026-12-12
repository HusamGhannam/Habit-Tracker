import { RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/Toast';
import { useArchiveHabitMutation } from '@/features/habits/hooks/useHabitDetails';
import type {
    ActionDevOutcome,
    Habit,
} from '@/features/habits/types/habit.types';
import { normalizeApiError, type NormalizedApiError } from '@/lib/api/errors';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface ArchiveHabitDialogProps {
    open: boolean;
    onClose: () => void;
    habit: Habit;
    onReloadLatest?: () => Promise<unknown>;
    onArchived?: (habit: Habit) => void;
    simulateOutcome?: ActionDevOutcome;
}

export function ArchiveHabitDialog({
    open,
    onClose,
    habit,
    onReloadLatest,
    onArchived,
    simulateOutcome,
}: ArchiveHabitDialogProps) {
    const { notify } = useToast();
    const mutation = useArchiveHabitMutation();

    const [submitError, setSubmitError] = useState<NormalizedApiError | null>(
        null,
    );
    const [versionConflict, setVersionConflict] = useState(false);
    const [reloading, setReloading] = useState(false);
    const inFlightRef = useRef(false);

    useEffect(() => {
        if (!open) return;
        setSubmitError(null);
        setVersionConflict(false);
    }, [open, habit.id, habit.version]);

    const handleConfirm = async () => {
        if (inFlightRef.current) return;
        inFlightRef.current = true;
        setSubmitError(null);
        setVersionConflict(false);

        try {
            const response = await mutation.mutateAsync({
                habitId: habit.id,
                version: habit.version,
                simulateOutcome: import.meta.env.DEV
                    ? simulateOutcome
                    : undefined,
            });

            notify(
                `Archived "${response.data.name}". Past entries and records remain saved.`,
                'success',
            );
            onArchived?.(response.data);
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

    const handleReload = async () => {
        if (!onReloadLatest) return;
        setReloading(true);
        try {
            await onReloadLatest();
            setVersionConflict(false);
            setSubmitError(null);
        } finally {
            setReloading(false);
        }
    };

    return (
        <Dialog
            open={open}
            onClose={() => {
                if (!mutation.isPending) {
                    onClose();
                }
            }}
            title={`Archive ${habit.name}?`}
            description="Archiving pauses daily tracking and removes this habit from your active dashboard."
            footer={
                <>
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={mutation.isPending}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="destructive"
                        onClick={handleConfirm}
                        loading={mutation.isPending}
                    >
                        Archive habit
                    </Button>
                </>
            }
        >
            <div className="space-y-3">
                {submitError ? (
                    <InlineAlert
                        tone={versionConflict ? 'warning' : 'error'}
                        title={
                            versionConflict
                                ? 'Habit changed in another session'
                                : 'Could not archive habit'
                        }
                        description={submitError.message}
                        action={
                            versionConflict && onReloadLatest ? (
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={handleReload}
                                    loading={reloading}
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

                <p className="text-sm leading-relaxed text-muted-foreground">
                    Your past activity entries, longest streaks, and lifetime
                    statistics stay intact. You can restore this habit anytime
                    from Archived habits.
                </p>
            </div>
        </Dialog>
    );
}
