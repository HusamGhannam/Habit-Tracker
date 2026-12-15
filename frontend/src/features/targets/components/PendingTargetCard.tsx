import { CalendarClock, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { Target } from '@/features/habits/types/habit.types';
import { formatLongDate } from '@/lib/format/dates';
import {
    formatDecimalString,
    formatFrequencyLabel,
} from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface PendingTargetCardProps {
    pendingTarget: Target;
    currentTarget: Target;
    unit: string;
    timezone: string;
    isArchived?: boolean;
    onReplaceTarget?: () => void;
}

export function PendingTargetCard({
    pendingTarget,
    currentTarget,
    unit,
    timezone,
    isArchived = false,
    onReplaceTarget,
}: PendingTargetCardProps) {
    const frequencyChanged = pendingTarget.period !== currentTarget.period;

    return (
        <Card className="space-y-4 border-info-border bg-info-bg/45 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-foreground">
                            Scheduled target change
                        </h2>
                        <Badge variant="info">Pending</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Takes effect starting{' '}
                        <span className="font-medium text-foreground">
                            {formatLongDate(
                                pendingTarget.effective_from,
                                timezone,
                            )}
                        </span>
                    </p>
                </div>

                {!isArchived && onReplaceTarget ? (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onReplaceTarget}
                    >
                        <RefreshCw
                            className="h-3.5 w-3.5 shrink-0"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                        <span>Replace scheduled</span>
                    </Button>
                ) : null}
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-info-border/70 bg-surface p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-info-bg text-info">
                    <CalendarClock
                        className="h-5 w-5"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                </span>
                <div className="min-w-0 space-y-1">
                    <p className="text-lg font-semibold tabular-nums text-foreground">
                        {formatDecimalString(pendingTarget.amount)} {unit} ·{' '}
                        {formatFrequencyLabel(pendingTarget.period)}
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                        Your current target (
                        {formatDecimalString(currentTarget.amount)} {unit} ·{' '}
                        {formatFrequencyLabel(
                            currentTarget.period,
                        ).toLowerCase()}
                        ) remains active until then.
                        {frequencyChanged
                            ? ' Current streaks will restart when this new frequency activates.'
                            : ''}
                    </p>
                </div>
            </div>
        </Card>
    );
}
