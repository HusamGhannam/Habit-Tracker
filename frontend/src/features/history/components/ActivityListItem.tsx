import { ChevronRight } from 'lucide-react';
import type {
    EntryHistoryItem,
    Habit,
} from '@/features/habits/types/habit.types';
import { useTheme } from '@/hooks/useTheme';
import { getHabitCardTheme } from '@/lib/color/habit-color';
import { getShortZoneLabel, formatTimeInZone } from '@/lib/format/dates';
import { formatDecimalString } from '@/lib/format/numbers';
import { getHabitIcon, ICON_STROKE } from '@/lib/icons/habit-icons';

export interface ActivityListItemProps {
    entry: EntryHistoryItem;
    habit?: Habit;
    timezone: string;
    onSelect: (entry: EntryHistoryItem) => void;
}

export function ActivityListItem({
    entry,
    habit,
    timezone,
    onSelect,
}: ActivityListItemProps) {
    const { isDark } = useTheme();
    const theme = getHabitCardTheme(habit?.color ?? '#3B82F6', 100, isDark);
    const HabitIcon = getHabitIcon(habit?.icon ?? 'sparkles');
    const isArchived = habit?.status === 'archived';
    const timeLabel = formatTimeInZone(entry.performed_at, timezone);
    const zoneLabel = getShortZoneLabel(entry.performed_at, timezone);
    const habitName = entry.habit_name ?? habit?.name ?? 'Habit';

    return (
        <li>
            <button
                type="button"
                onClick={() => onSelect(entry)}
                aria-label={`Inspect ${habitName} entry +${formatDecimalString(entry.amount)} ${entry.unit} at ${timeLabel}`}
                className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
            >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span
                        aria-hidden="true"
                        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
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

                    <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                            <span className="truncate text-sm font-semibold text-foreground">
                                {habitName}
                            </span>
                            {isArchived ? (
                                <span className="text-xs font-medium text-muted-foreground">
                                    · Archived
                                </span>
                            ) : null}
                        </div>

                        <p className="text-xs tabular-nums text-muted-foreground">
                            <time dateTime={entry.performed_at}>
                                {timeLabel}
                            </time>{' '}
                            <span>· {zoneLabel}</span>
                        </p>

                        {entry.note ? (
                            <p className="line-clamp-2 break-words pt-0.5 text-xs leading-relaxed text-muted-foreground">
                                {entry.note}
                            </p>
                        ) : null}
                    </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-semibold tabular-nums text-foreground">
                        +{formatDecimalString(entry.amount)} {entry.unit}
                    </span>
                    <ChevronRight
                        className="h-4 w-4 text-muted-foreground"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                </div>
            </button>
        </li>
    );
}
