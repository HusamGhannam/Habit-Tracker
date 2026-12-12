import { CheckCircle2, Lock, RefreshCw } from 'lucide-react';
import { Link } from 'react-router';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Button, buttonVariants } from '@/components/ui/Button';
import type { ConfirmedActivityResult } from '@/features/entries/hooks/useRegisterActivity';
import { formatDateTime } from '@/lib/format/dates';
import {
    formatDecimalString,
    formatPercentage,
    formatProgressStatusLabel,
} from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export interface ActivitySuccessFeedbackProps {
    result: ConfirmedActivityResult;
    habitName: string;
    unit: string;
    timezone: string;
    isRefreshingProgress?: boolean;
    onRetryRefresh: () => void;
    onLogAnother: () => void;
    onDone: () => void;
}

export function ActivitySuccessFeedback({
    result,
    habitName,
    unit,
    timezone,
    isRefreshingProgress = false,
    onRetryRefresh,
    onLogAnother,
    onDone,
}: ActivitySuccessFeedbackProps) {
    const {
        entry,
        habitSummary,
        idempotencyReplayed,
        newlyLockedUnit,
        refreshFailed,
    } = result;
    const progress = habitSummary.progress;

    return (
        <div role="status" aria-live="polite" className="space-y-4">
            <div className="flex items-start gap-3 rounded-2xl border border-success/35 bg-success/10 p-4">
                <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-success"
                    strokeWidth={ICON_STROKE}
                    aria-hidden="true"
                />
                <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-base font-semibold text-foreground">
                        {idempotencyReplayed
                            ? `Already recorded +${formatDecimalString(entry.amount)} ${unit}`
                            : `Logged +${formatDecimalString(entry.amount)} ${unit}`}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {habitName} ·{' '}
                        <time dateTime={entry.performed_at}>
                            {formatDateTime(entry.performed_at, timezone)}
                        </time>
                    </p>
                    {idempotencyReplayed ? (
                        <p className="text-xs leading-relaxed text-muted-foreground">
                            Your earlier request already succeeded, so no
                            duplicate entry was added.
                        </p>
                    ) : null}
                    {entry.note ? (
                        <p className="pt-1 text-xs italic text-muted-foreground">
                            “{entry.note}”
                        </p>
                    ) : null}
                </div>
            </div>

            {progress ? (
                <div className="space-y-1.5 rounded-xl border border-border bg-surface-muted/45 p-3.5">
                    <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground">
                            Current period progress
                        </span>
                        <span className="text-sm font-semibold tabular-nums text-foreground">
                            {formatPercentage(progress.percentage)}
                        </span>
                    </div>
                    <p className="text-sm font-semibold tabular-nums text-foreground">
                        {formatDecimalString(progress.amount)} /{' '}
                        {formatDecimalString(progress.target)} {unit} ·{' '}
                        <span className="font-normal text-muted-foreground">
                            {formatProgressStatusLabel(progress.status)}
                        </span>
                    </p>
                </div>
            ) : null}

            {newlyLockedUnit ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-muted/40 p-3 text-xs text-muted-foreground">
                    <Lock
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                    <p>
                        This first entry permanently locked{' '}
                        <span className="font-medium text-foreground">
                            {unit}
                        </span>{' '}
                        as the measurement unit for {habitName} so history stays
                        consistent.
                    </p>
                </div>
            ) : null}

            {refreshFailed ? (
                <InlineAlert
                    tone="warning"
                    title="Activity saved; refreshing progress"
                    description="Your entry is saved, though latest dashboard totals couldn’t refresh right now. Refresh safely without re-sending the entry."
                    action={
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            loading={isRefreshingProgress}
                            onClick={onRetryRefresh}
                        >
                            <RefreshCw
                                className="h-3.5 w-3.5 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                            <span>Retry refresh</span>
                        </Button>
                    }
                />
            ) : null}

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onLogAnother}
                    >
                        Log another
                    </Button>
                    <Link
                        to={`/habits/${entry.habit_id}`}
                        onClick={onDone}
                        className={cn(
                            buttonVariants({ variant: 'ghost', size: 'md' }),
                            'no-underline',
                        )}
                    >
                        View details
                    </Link>
                </div>
                <Button type="button" variant="primary" onClick={onDone}>
                    Done
                </Button>
            </div>
        </div>
    );
}
