import {
    ArrowLeft,
    Pencil,
    Plus,
    RotateCcw,
    SlidersHorizontal,
} from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonVariants } from '@/components/ui/Button';
import { HabitManagementMenu } from '@/features/habits/components/HabitManagementMenu';
import type { Habit } from '@/features/habits/types/habit.types';
import { useTheme } from '@/hooks/useTheme';
import { getHabitCardTheme } from '@/lib/color/habit-color';
import { formatShortDate } from '@/lib/format/dates';
import {
    formatDecimalString,
    formatFrequencyLabel,
} from '@/lib/format/numbers';
import { getHabitIcon, ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export interface HabitDetailsHeaderProps {
    habit: Habit;
    startedAtIso: string;
    timezone: string;
    onLogActivity?: () => void;
    onChangeTarget: () => void;
    onArchiveRequest: () => void;
    onRestoreRequest: () => void;
}

export function HabitDetailsHeader({
    habit,
    startedAtIso,
    timezone,
    onLogActivity,
    onChangeTarget,
    onArchiveRequest,
    onRestoreRequest,
}: HabitDetailsHeaderProps) {
    const { isDark } = useTheme();
    const isArchived = habit.status === 'archived';
    const cardTheme = getHabitCardTheme(habit.color, 35, isDark);
    const HabitIcon = getHabitIcon(habit.icon);

    return (
        <header className="space-y-4">
            <div className="flex min-h-11 items-center justify-between gap-3">
                <Link
                    to={isArchived ? '/habits/archived' : '/habits'}
                    className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground no-underline transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                    <ArrowLeft
                        className="h-4 w-4 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                    <span>
                        {isArchived
                            ? 'Back to archived habits'
                            : 'Back to habits'}
                    </span>
                </Link>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3.5">
                    <span
                        aria-hidden="true"
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border"
                        style={{
                            backgroundColor: cardTheme.iconBg,
                            color: cardTheme.iconColor,
                            borderColor: cardTheme.borderColor,
                        }}
                    >
                        <HabitIcon
                            className="h-6 w-6"
                            strokeWidth={ICON_STROKE}
                        />
                    </span>

                    <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1
                                tabIndex={-1}
                                data-page-heading="true"
                                className="text-2xl font-semibold leading-tight tracking-tight break-words text-foreground focus:outline-none sm:text-[1.75rem]"
                            >
                                {habit.name}
                            </h1>
                            <Badge variant={isArchived ? 'neutral' : 'success'}>
                                {isArchived ? 'Archived' : 'Active'}
                            </Badge>
                        </div>

                        <p className="text-xs font-medium text-muted-foreground">
                            {formatFrequencyLabel(habit.current_target.period)}{' '}
                            · {formatDecimalString(habit.current_target.amount)}{' '}
                            {habit.unit} · Started{' '}
                            {formatShortDate(startedAtIso, timezone, true)}
                        </p>

                        {habit.description ? (
                            <p className="max-w-2xl text-sm leading-relaxed text-foreground">
                                {habit.description}
                            </p>
                        ) : null}

                        {habit.motivation ? (
                            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                                Why it matters: {habit.motivation}
                            </p>
                        ) : null}
                    </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {!isArchived ? (
                        <>
                            {onLogActivity ? (
                                <Button
                                    variant="primary"
                                    size="md"
                                    onClick={onLogActivity}
                                >
                                    <Plus
                                        className="h-4 w-4 shrink-0"
                                        strokeWidth={ICON_STROKE}
                                        aria-hidden="true"
                                    />
                                    <span>Log activity</span>
                                </Button>
                            ) : null}
                            <Button
                                variant="outline"
                                size="md"
                                onClick={onChangeTarget}
                            >
                                <SlidersHorizontal
                                    className="h-4 w-4 shrink-0"
                                    strokeWidth={ICON_STROKE}
                                    aria-hidden="true"
                                />
                                <span>Change target</span>
                            </Button>
                            <Link
                                to={`/habits/${habit.id}/edit`}
                                className={cn(
                                    buttonVariants({
                                        variant: 'outline',
                                        size: 'md',
                                    }),
                                    'no-underline',
                                )}
                            >
                                <Pencil
                                    className="h-4 w-4 shrink-0"
                                    strokeWidth={ICON_STROKE}
                                    aria-hidden="true"
                                />
                                <span>Edit</span>
                            </Link>
                        </>
                    ) : (
                        <Button
                            variant="primary"
                            size="md"
                            onClick={onRestoreRequest}
                        >
                            <RotateCcw
                                className="h-4 w-4 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                            <span>Restore habit</span>
                        </Button>
                    )}

                    <HabitManagementMenu
                        habit={habit}
                        onChangeTarget={onChangeTarget}
                        onArchiveRequest={onArchiveRequest}
                        onRestoreRequest={onRestoreRequest}
                    />
                </div>
            </div>
        </header>
    );
}
