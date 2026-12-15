import { Link } from 'react-router';
import type { HabitSummary } from '@/features/dashboard/types/dashboard.types';
import { HabitProgress } from '@/features/habits/components/HabitProgress';
import { HabitStreaks } from '@/features/habits/components/HabitStreaks';
import { QuickLogButton } from '@/features/habits/components/QuickLogButton';
import { useTheme } from '@/hooks/useTheme';
import { getHabitCardTheme } from '@/lib/color/habit-color';
import {
    formatFrequencyLabel,
    formatProgressStatusLabel,
} from '@/lib/format/numbers';
import { getHabitIcon, ICON_STROKE } from '@/lib/icons/habit-icons';

export interface HabitCardProps {
    habit: HabitSummary;
    onQuickLog?: (habit: HabitSummary) => void;
    interactive?: boolean;
}

export function HabitCard({
    habit,
    onQuickLog,
    interactive = true,
}: HabitCardProps) {
    const { isDark } = useTheme();
    const percentage = habit.progress?.percentage ?? 0;
    const cardTheme = getHabitCardTheme(habit.color, percentage, isDark);
    const HabitIcon = getHabitIcon(habit.icon);

    const frequencyLabel = habit.target
        ? formatFrequencyLabel(habit.target.period)
        : habit.period
          ? formatFrequencyLabel(habit.period.type)
          : 'Habit';

    const statusLabel = habit.progress
        ? formatProgressStatusLabel(habit.progress.status)
        : null;

    return (
        <article
            aria-label={habit.name}
            className="group relative flex flex-col justify-between gap-4 rounded-2xl border p-5 transition-[background-color,border-color,box-shadow] duration-200"
            style={{
                backgroundColor: cardTheme.surfaceBg,
                borderColor: cardTheme.borderColor,
                color: cardTheme.foreground,
            }}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                    <span
                        aria-hidden="true"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors duration-200"
                        style={{
                            backgroundColor: cardTheme.iconBg,
                            color: cardTheme.iconColor,
                        }}
                    >
                        <HabitIcon
                            className="h-5 w-5"
                            strokeWidth={ICON_STROKE}
                        />
                    </span>

                    <div className="min-w-0 space-y-0.5">
                        <h3 className="text-base font-semibold leading-snug tracking-tight">
                            {interactive ? (
                                <Link
                                    to={`/habits/${habit.id}`}
                                    className="text-inherit no-underline after:absolute after:inset-0 after:z-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-2 focus-visible:after:ring-offset-background"
                                >
                                    <span className="line-clamp-2 break-words">
                                        {habit.name}
                                    </span>
                                </Link>
                            ) : (
                                <span className="line-clamp-2 break-words">
                                    {habit.name}
                                </span>
                            )}
                        </h3>
                        <p
                            className="flex flex-wrap items-center gap-1.5 text-xs font-medium"
                            style={{ color: cardTheme.mutedForeground }}
                        >
                            <span>{frequencyLabel}</span>
                            {statusLabel ? (
                                <>
                                    <span aria-hidden="true">·</span>
                                    <span>{statusLabel}</span>
                                </>
                            ) : null}
                        </p>
                    </div>
                </div>

                {interactive && onQuickLog ? (
                    <QuickLogButton
                        habitName={habit.name}
                        cardTheme={cardTheme}
                        onClick={() => onQuickLog(habit)}
                    />
                ) : (
                    <span
                        aria-hidden="true"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-lg font-medium opacity-55"
                        style={{
                            backgroundColor: cardTheme.actionBg,
                            color: cardTheme.actionFg,
                            borderColor: cardTheme.actionBorder,
                        }}
                    >
                        +
                    </span>
                )}
            </div>

            <HabitProgress
                habitName={habit.name}
                unit={habit.unit}
                progress={habit.progress}
                cardTheme={cardTheme}
            />

            <HabitStreaks
                streaks={habit.streaks}
                period={habit.period}
                cardTheme={cardTheme}
            />
        </article>
    );
}
