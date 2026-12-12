import { ArrowUpRight, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { ErrorState } from '@/components/common/ErrorState';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ArchivedActivityNotice } from '@/features/entries/components/ArchivedActivityNotice';
import { useActivityDetails } from '@/features/entries/hooks/useActivityDetails';
import type {
    ActivityHabitContext,
    Entry,
} from '@/features/entries/types/entry.types';
import { useHabitDetails } from '@/features/habits/hooks/useHabitDetails';
import { useTheme } from '@/hooks/useTheme';
import { normalizeApiError } from '@/lib/api/errors';
import { getHabitCardTheme } from '@/lib/color/habit-color';
import { formatDateTime, getShortZoneLabel } from '@/lib/format/dates';
import { formatDecimalString } from '@/lib/format/numbers';
import { getHabitIcon, ICON_STROKE } from '@/lib/icons/habit-icons';

export interface ActivityDetailsDialogProps {
    open: boolean;
    entryId: number | null;
    fallbackEntry?: Entry | null;
    habitContext: ActivityHabitContext | null;
    timezone: string;
    onClose: () => void;
    onEditRequest: (entry: Entry) => void;
    onDeleteRequest: (entry: Entry, etag: string | null) => void;
}

export function ActivityDetailsDialog({
    open,
    entryId,
    fallbackEntry = null,
    habitContext,
    timezone,
    onClose,
    onEditRequest,
    onDeleteRequest,
}: ActivityDetailsDialogProps) {
    const { isDark } = useTheme();
    const detailsQuery = useActivityDetails(entryId, {
        enabled: open && entryId !== null && entryId > 0,
    });

    const entry = detailsQuery.data?.entry ?? fallbackEntry;
    const etag = detailsQuery.data?.etag ?? null;
    const habitId = entry?.habit_id ?? habitContext?.id ?? 0;

    const habitDetailsQuery = useHabitDetails(habitId, {
        enabled: open && !habitContext && habitId > 0,
    });

    const resolvedHabit: ActivityHabitContext | null = (() => {
        if (habitContext) return habitContext;
        const h = habitDetailsQuery.data?.data.habit;
        if (!h) return null;
        return {
            id: h.id,
            name: h.name,
            icon: h.icon,
            color: h.color,
            unit: h.unit,
            allows_decimal: h.allows_decimal,
            unit_locked: h.unit_locked,
            status: h.status,
            current_target: h.current_target,
        };
    })();

    const effectiveTimezone = detailsQuery.data?.meta?.timezone ?? timezone;
    const isArchived = resolvedHabit?.status === 'archived';
    const habitName = resolvedHabit?.name ?? 'Habit activity';
    const unit = resolvedHabit?.unit ?? '';
    const theme = getHabitCardTheme(
        resolvedHabit?.color ?? '#3B82F6',
        100,
        isDark,
    );
    const HabitIcon = getHabitIcon(resolvedHabit?.icon ?? 'sparkles');

    const isEdited = Boolean(
        entry &&
        entry.created_at &&
        entry.updated_at &&
        entry.updated_at !== entry.created_at,
    );

    const footer =
        entry && !detailsQuery.isError ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                {!isArchived ? (
                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onDeleteRequest(entry, etag)}
                            className="border-destructive/35 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                            <Trash2
                                className="h-4 w-4 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                            <span>Delete</span>
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            onClick={() => onEditRequest(entry)}
                        >
                            <Pencil
                                className="h-4 w-4 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                            <span>Edit activity</span>
                        </Button>
                    </div>
                ) : (
                    <div />
                )}

                <Button type="button" variant="ghost" onClick={onClose}>
                    Close
                </Button>
            </div>
        ) : undefined;

    return (
        <BottomSheet
            open={open}
            onClose={onClose}
            title="Activity details"
            description="Inspect recorded amount, tracking time, and audit timestamps."
            footer={footer}
        >
            {detailsQuery.isLoading && !entry ? (
                <div
                    aria-label="Loading activity details"
                    aria-busy="true"
                    className="space-y-4"
                >
                    <Skeleton className="h-20 rounded-2xl" />
                    <Skeleton className="h-24 rounded-xl" />
                    <Skeleton className="h-16 rounded-xl" />
                </div>
            ) : detailsQuery.isError && !entry ? (
                <ErrorState
                    title="Unable to load activity"
                    description={normalizeApiError(detailsQuery.error).message}
                    onRetry={() => {
                        void detailsQuery.refetch();
                    }}
                    retrying={detailsQuery.isFetching}
                />
            ) : entry ? (
                <div className="space-y-4">
                    <section
                        aria-label="Habit and quantity summary"
                        className="rounded-2xl border p-4"
                        style={{
                            backgroundColor: theme.surfaceBg,
                            borderColor: theme.borderColor,
                        }}
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                                <span
                                    aria-hidden="true"
                                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                                    style={{
                                        backgroundColor: theme.iconBg,
                                        color: theme.iconColor,
                                        borderColor: theme.borderColor,
                                    }}
                                >
                                    <HabitIcon
                                        className="h-5 w-5"
                                        strokeWidth={ICON_STROKE}
                                    />
                                </span>
                                <div className="min-w-0 space-y-0.5">
                                    <h3
                                        className="truncate text-base font-semibold"
                                        style={{ color: theme.foreground }}
                                    >
                                        {habitName}
                                    </h3>
                                    <p
                                        className="text-xs font-medium"
                                        style={{
                                            color: theme.mutedForeground,
                                        }}
                                    >
                                        {isArchived
                                            ? 'Archived habit'
                                            : 'Active habit'}
                                    </p>
                                </div>
                            </div>

                            <Link
                                to={`/habits/${entry.habit_id}`}
                                onClick={onClose}
                                className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold no-underline transition-colors hover:bg-surface/60"
                                style={{ color: theme.foreground }}
                            >
                                <span>Open habit</span>
                                <ArrowUpRight
                                    className="h-3.5 w-3.5"
                                    strokeWidth={ICON_STROKE}
                                    aria-hidden="true"
                                />
                            </Link>
                        </div>

                        <div
                            className="mt-4 border-t pt-3"
                            style={{ borderColor: theme.borderColor }}
                        >
                            <p
                                className="text-xs font-medium"
                                style={{ color: theme.mutedForeground }}
                            >
                                Recorded amount
                            </p>
                            <p
                                className="mt-0.5 text-3xl font-semibold tracking-tight tabular-nums"
                                style={{ color: theme.foreground }}
                            >
                                +{formatDecimalString(entry.amount)}{' '}
                                <span className="text-lg font-medium">
                                    {unit}
                                </span>
                            </p>
                        </div>
                    </section>

                    {isArchived ? (
                        <ArchivedActivityNotice habitId={entry.habit_id} />
                    ) : null}

                    <section
                        aria-label="Activity note"
                        className="space-y-1.5 rounded-xl border border-border bg-surface-muted/35 p-3.5"
                    >
                        <h4 className="text-xs font-semibold text-muted-foreground">
                            Note
                        </h4>
                        {entry.note ? (
                            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
                                {entry.note}
                            </p>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                No note added.
                            </p>
                        )}
                    </section>

                    <dl className="grid gap-3 rounded-xl border border-border p-3.5 text-xs sm:grid-cols-2">
                        <div className="space-y-0.5 sm:col-span-2">
                            <dt className="font-medium text-muted-foreground">
                                Performed at (tracking timezone)
                            </dt>
                            <dd className="text-sm font-semibold tabular-nums text-foreground">
                                {formatDateTime(
                                    entry.performed_at,
                                    effectiveTimezone,
                                )}{' '}
                                <span className="font-normal text-muted-foreground">
                                    ·{' '}
                                    {getShortZoneLabel(
                                        entry.performed_at,
                                        effectiveTimezone,
                                    )}{' '}
                                    ({effectiveTimezone})
                                </span>
                            </dd>
                        </div>

                        <div className="space-y-0.5">
                            <dt className="font-medium text-muted-foreground">
                                Recorded at
                            </dt>
                            <dd className="tabular-nums text-foreground">
                                {formatDateTime(
                                    entry.created_at,
                                    effectiveTimezone,
                                )}
                            </dd>
                        </div>

                        <div className="space-y-0.5">
                            <dt className="font-medium text-muted-foreground">
                                Last edited
                            </dt>
                            <dd className="tabular-nums text-foreground">
                                {isEdited
                                    ? formatDateTime(
                                          entry.updated_at,
                                          effectiveTimezone,
                                      )
                                    : 'Unedited'}
                            </dd>
                        </div>
                    </dl>
                </div>
            ) : null}
        </BottomSheet>
    );
}
