import { GitCompareArrows } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import type { EntryConflictState } from '@/features/entries/hooks/useEditActivity';
import { formatDateTime } from '@/lib/format/dates';
import { formatDecimalString } from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface ActivityConflictDialogProps {
    open: boolean;
    conflict: EntryConflictState | null;
    unit: string;
    timezone: string;
    isReloading?: boolean;
    onReloadLatest: () => void;
    onDiscard: () => void;
}

export function ActivityConflictDialog({
    open,
    conflict,
    unit,
    timezone,
    isReloading = false,
    onReloadLatest,
    onDiscard,
}: ActivityConflictDialogProps) {
    if (!conflict) {
        return null;
    }

    const {
        latestEntry,
        submittedAmount,
        submittedPerformedAt,
        submittedNote,
    } = conflict;

    return (
        <Dialog
            open={open}
            onClose={onDiscard}
            title="Activity changed elsewhere"
            description="A newer version of this activity was saved on the server before your changes arrived. Review the differences before continuing."
            footer={
                <>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onDiscard}
                        disabled={isReloading}
                    >
                        Discard my edits
                    </Button>
                    <Button
                        type="button"
                        variant="primary"
                        loading={isReloading}
                        onClick={onReloadLatest}
                    >
                        Reload latest version
                    </Button>
                </>
            }
        >
            <div className="space-y-4">
                <div className="flex items-start gap-2.5 rounded-xl border border-warning/35 bg-warning/10 p-3 text-xs text-foreground">
                    <GitCompareArrows
                        className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                    <p className="leading-relaxed">
                        Reloading updates the editor with version{' '}
                        <span className="font-semibold tabular-nums">
                            v{latestEntry.version}
                        </span>{' '}
                        so you can safely reapply only the changes you still
                        need.
                    </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2 rounded-xl border border-border bg-surface-muted/45 p-3">
                        <p className="text-xs font-semibold text-foreground">
                            Your pending edits
                        </p>
                        <dl className="space-y-1.5 text-xs">
                            <div>
                                <dt className="text-muted-foreground">
                                    Amount
                                </dt>
                                <dd className="font-medium tabular-nums text-foreground">
                                    +{formatDecimalString(submittedAmount)}{' '}
                                    {unit}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">
                                    Performed
                                </dt>
                                <dd className="font-medium tabular-nums text-foreground">
                                    {formatDateTime(
                                        submittedPerformedAt,
                                        timezone,
                                    )}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">Note</dt>
                                <dd className="break-words text-foreground">
                                    {submittedNote ?? 'No note'}
                                </dd>
                            </div>
                        </dl>
                    </div>

                    <div className="space-y-2 rounded-xl border border-primary/35 bg-primary-subtle/25 p-3">
                        <p className="text-xs font-semibold text-foreground">
                            Latest saved (v{latestEntry.version})
                        </p>
                        <dl className="space-y-1.5 text-xs">
                            <div>
                                <dt className="text-muted-foreground">
                                    Amount
                                </dt>
                                <dd className="font-medium tabular-nums text-foreground">
                                    +{formatDecimalString(latestEntry.amount)}{' '}
                                    {unit}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">
                                    Performed
                                </dt>
                                <dd className="font-medium tabular-nums text-foreground">
                                    {formatDateTime(
                                        latestEntry.performed_at,
                                        timezone,
                                    )}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">Note</dt>
                                <dd className="break-words text-foreground">
                                    {latestEntry.note ?? 'No note'}
                                </dd>
                            </div>
                        </dl>
                    </div>
                </div>
            </div>
        </Dialog>
    );
}
