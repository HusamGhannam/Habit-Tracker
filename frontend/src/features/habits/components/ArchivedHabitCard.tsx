import { RotateCcw } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonVariants } from '@/components/ui/Button';
import type { Habit } from '@/features/habits/types/habit.types';
import { useTheme } from '@/hooks/useTheme';
import { getHabitCardTheme } from '@/lib/color/habit-color';
import {
    formatDecimalString,
    formatFrequencyLabel,
} from '@/lib/format/numbers';
import { getHabitIcon, ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export interface ArchivedHabitCardProps {
    habit: Habit;
    onRestoreRequest: (habit: Habit) => void;
}

export function ArchivedHabitCard({
    habit,
    onRestoreRequest,
}: ArchivedHabitCardProps) {
    const { isDark } = useTheme();
    const cardTheme = getHabitCardTheme(habit.color, 18, isDark);
    const HabitIcon = getHabitIcon(habit.icon);

    return (
        <article
            aria-label={habit.name}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 text-foreground shadow-[var(--shadow-sm)]"
        >
            <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                        <span
                            aria-hidden="true"
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                            style={{
                                backgroundColor: cardTheme.iconBg,
                                color: cardTheme.iconColor,
                                borderColor: cardTheme.borderColor,
                            }}
                        >
                            <HabitIcon
                                className="h-5 w-5"
                                strokeWidth={ICON_STROKE}
                            />
                        </span>

                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-base font-semibold leading-snug break-words text-foreground">
                                    {habit.name}
                                </h2>
                                <Badge variant="neutral">Archived</Badge>
                            </div>
                            <p className="text-xs font-medium text-muted-foreground tabular-nums">
                                {formatFrequencyLabel(
                                    habit.current_target.period,
                                )}{' '}
                                ·{' '}
                                {formatDecimalString(
                                    habit.current_target.amount,
                                )}{' '}
                                {habit.unit}
                            </p>
                        </div>
                    </div>
                </div>

                {habit.description ? (
                    <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                        {habit.description}
                    </p>
                ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                <Link
                    to={`/habits/${habit.id}`}
                    className={cn(
                        buttonVariants({ variant: 'outline', size: 'sm' }),
                        'no-underline',
                    )}
                >
                    View details
                </Link>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onRestoreRequest(habit)}
                >
                    <RotateCcw
                        className="h-3.5 w-3.5 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                    <span>Restore</span>
                </Button>
            </div>
        </article>
    );
}
