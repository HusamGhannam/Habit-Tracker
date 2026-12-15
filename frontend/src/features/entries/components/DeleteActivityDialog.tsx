import { AlertTriangle } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { ArchivedActivityNotice } from '@/features/entries/components/ArchivedActivityNotice';
import { useDeleteActivity } from '@/features/entries/hooks/useDeleteActivity';
import type {
    ActivityHabitContext,
    Entry,
    EntryDeleteDevOutcome,
    EntryDetailsResult,
} from '@/features/entries/types/entry.types';
import { formatDateTime, getShortZoneLabel } from '@/lib/format/dates';
import { formatDecimalString } from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

const DELETE_DEV_OUTCOMES: readonly {
    value: EntryDeleteDevOutcome;
    label: string;
}[] = [
    { value: 'success', label: 'Success (200 Deleted)' },
    { value: 'precondition_failed', label: '412 Stale ETag mismatch' },
    { value: 'missing_precondition', label: '428 Missing If-Match' },
    { value: 'already_deleted', label: '404 Already deleted' },
    { value: 'habit_archived', label: '409 Habit archived' },
    { value: 'forbidden', label: '403 Forbidden' },
    { value: 'rate_limited', label: '429 Rate limited' },
    { value: 'uncertain_network', label: 'Network error (uncertain)' },
    { value: 'uncertain_server', label: '503 timeout (uncertain)' },
    { value: 'post_save_refresh_error', label: 'Deleted + refresh failed' },
] as const;

export interface DeleteActivityDialogProps {
    open: boolean;
    entry: Entry | null;
    etag: string | null;
    habitContext: ActivityHabitContext | null;
    timezone: string;
    onRefreshDetails: () => Promise<EntryDetailsResult | null>;
    onDeleted: (deletedEntryId: number, habitId: number) => void;
    onClose: () => void;
}

export function DeleteActivityDialog({
    open,
    entry,
    etag,
    habitContext,
    timezone,
    onRefreshDetails,
    onDeleted,
    onClose,
}: DeleteActivityDialogProps) {
    const devSelectId = useId();
    const [devOutcome, setDevOutcome] =
        useState<EntryDeleteDevOutcome>('success');

    const unit = habitContext?.unit ?? '';
    const habitName = habitContext?.name ?? 'Habit';
    const isArchived = habitContext?.status === 'archived';

    const controller = useDeleteActivity({
        entry,
        etag,
        unit,
        simulateOutcome: import.meta.env.DEV ? devOutcome : undefined,
        onRefreshDetails,
        onDeleted,
        onClose,
    });

    const { resetState } = controller;

    useEffect(() => {
        if (!open) {
            resetState();
            setDevOutcome('success');
        }
    }, [open, resetState]);

    if (!entry) {
        return null;
    }

    const handleClose = () => {
        if (!controller.isPending) {
            onClose();
        }
    };

    const isArchivedError =
        isArchived || controller.error?.code === 'HABIT_ARCHIVED';

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            title="Delete this activity?"
            description="This activity will be permanently removed from your history, and affected progress and streaks will recalculate."
            footer={
                <>
                    <Button
                        type="button"
                        variant="outline"
                        disabled={controller.isPending}
                        onClick={handleClose}
                    >
                        Keep activity
                    </Button>
                    {!isArchivedError ? (
                        <Button
                            type="button"
                            variant="destructive"
                            loading={controller.isPending}
                            disabled={controller.isUncertain}
                            onClick={() => void controller.confirmDelete()}
                        >
                            Delete activity
                        </Button>
                    ) : null}
                </>
            }
        >
            <div className="space-y-4">
                <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5 text-sm">
                    <p className="font-semibold text-foreground">
                        +{formatDecimalString(entry.amount)} {unit} ·{' '}
                        {habitName}
                    </p>
                    <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                        Performed {formatDateTime(entry.performed_at, timezone)}{' '}
                        · {getShortZoneLabel(entry.performed_at, timezone)}
                    </p>
                    {entry.note ? (
                        <p className="mt-2 line-clamp-2 break-words text-xs text-muted-foreground">
                            “{entry.note}”
                        </p>
                    ) : null}
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/8 p-3 text-xs text-foreground">
                    <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                    <p className="leading-relaxed">
                        This permanently deletes the entry. The habit’s
                        measurement unit remains locked once any activity has
                        ever been recorded.
                    </p>
                </div>

                {isArchivedError ? (
                    <ArchivedActivityNotice habitId={entry.habit_id} />
                ) : null}

                {controller.statusNote && !controller.error ? (
                    <InlineAlert
                        tone="info"
                        title="Latest entry verified"
                        description={controller.statusNote}
                    />
                ) : null}

                {controller.error && !isArchivedError ? (
                    controller.isUncertain ? (
                        <InlineAlert
                            tone="warning"
                            title="Deletion status is uncertain"
                            description={controller.error.message}
                            action={
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    loading={controller.isPending}
                                    onClick={() =>
                                        void controller.reconcileUncertainDelete()
                                    }
                                >
                                    Check if still present
                                </Button>
                            }
                        />
                    ) : (
                        <InlineAlert
                            tone="error"
                            title={
                                controller.error.status === 412 ||
                                controller.error.status === 428
                                    ? 'Entry changed before deletion'
                                    : 'Unable to delete activity'
                            }
                            description={
                                controller.statusNote
                                    ? `${controller.error.message} ${controller.statusNote}`
                                    : controller.error.message
                            }
                        />
                    )
                ) : null}

                {import.meta.env.DEV ? (
                    <div className="rounded-xl border border-dashed border-border bg-surface-muted/35 p-3">
                        <label
                            htmlFor={devSelectId}
                            className="block text-xs font-medium text-muted-foreground"
                        >
                            Dev delete outcome preview
                        </label>
                        <select
                            id={devSelectId}
                            value={devOutcome}
                            onChange={(event) =>
                                setDevOutcome(
                                    event.target.value as EntryDeleteDevOutcome,
                                )
                            }
                            className="mt-1.5 min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground"
                        >
                            {DELETE_DEV_OUTCOMES.map((item) => (
                                <option key={item.value} value={item.value}>
                                    {item.label}
                                </option>
                            ))}
                        </select>
                    </div>
                ) : null}
            </div>
        </Dialog>
    );
}
