import { CalendarCheck, SlidersHorizontal } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { Target } from '@/features/habits/types/habit.types';
import { formatShortDate } from '@/lib/format/dates';
import {
    formatDecimalString,
    formatFrequencyLabel,
} from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface CurrentTargetCardProps {
    target: Target;
    unit: string;
    timezone: string;
    isArchived?: boolean;
    onChangeTarget: () => void;
}

export function CurrentTargetCard({
    target,
    unit,
    timezone,
    isArchived = false,
    onChangeTarget,
}: CurrentTargetCardProps) {
    return (
        <Card className="space-y-4 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-foreground">
                            Current target
                        </h2>
                        <Badge variant="success">Active</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Active since{' '}
                        {formatShortDate(target.effective_from, timezone, true)}
                    </p>
                </div>

                {!isArchived ? (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onChangeTarget}
                    >
                        <SlidersHorizontal
                            className="h-4 w-4 shrink-0"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                        <span>Change target</span>
                    </Button>
                ) : null}
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-muted/40 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-selected text-primary">
                    <CalendarCheck
                        className="h-5 w-5"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                </span>
                <div className="min-w-0 space-y-0.5">
                    <p className="text-lg font-semibold tabular-nums text-foreground">
                        {formatDecimalString(target.amount)} {unit} ·{' '}
                        {formatFrequencyLabel(target.period)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        Evaluated against each complete{' '}
                        {target.period === 'daily'
                            ? 'calendar day'
                            : target.period === 'weekly'
                              ? 'Monday–Sunday week'
                              : 'calendar month'}
                        .
                    </p>
                </div>
            </div>

            {isArchived ? (
                <p className="text-xs text-muted-foreground">
                    Restore this habit before scheduling a new target.
                </p>
            ) : null}
        </Card>
    );
}
