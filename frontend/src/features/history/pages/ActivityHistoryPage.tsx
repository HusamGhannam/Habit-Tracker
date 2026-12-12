import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { ErrorState } from '@/components/common/ErrorState';
import { PageContainer } from '@/components/common/PageContainer';
import { PageHeader } from '@/components/common/PageHeader';
import { Card } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { getDashboardViewer } from '@/features/dashboard/api/dashboardApi';
import { fetchEntryDetails } from '@/features/entries/api/entriesApi';
import { ActivityDetailsDialog } from '@/features/entries/components/ActivityDetailsDialog';
import { DeleteActivityDialog } from '@/features/entries/components/DeleteActivityDialog';
import { EditActivityDialog } from '@/features/entries/components/EditActivityDialog';
import type {
    ActivityHabitContext,
    Entry,
} from '@/features/entries/types/entry.types';
import { fetchHabitsList } from '@/features/habits/api/habitsApi';
import type {
    EntryHistoryItem,
    Habit,
    Period,
} from '@/features/habits/types/habit.types';
import { ActivityTimeline } from '@/features/history/components/ActivityTimeline';
import { HistoryEmptyState } from '@/features/history/components/HistoryEmptyState';
import { HistoryFilters } from '@/features/history/components/HistoryFilters';
import { HistoryPagination } from '@/features/history/components/HistoryPagination';
import { HistorySkeleton } from '@/features/history/components/HistorySkeleton';
import { useActivityHistory } from '@/features/history/hooks/useActivityHistory';
import { useHistoryFilters } from '@/features/history/hooks/useHistoryFilters';
import type {
    HistoryDevScenario,
    HistoryViewMode,
} from '@/features/history/types/history.types';
import { PeriodHistory } from '@/features/performance/components/PeriodHistory';
import { normalizeApiError } from '@/lib/api/errors';
import { formatHalfOpenPeriodQueryRange } from '@/lib/format/dates';

const VIEW_OPTIONS: readonly { value: HistoryViewMode; label: string }[] = [
    { value: 'activities', label: 'Activities' },
    { value: 'periods', label: 'Periods' },
] as const;

const HISTORY_DEV_SCENARIOS: readonly {
    value: HistoryDevScenario;
    label: string;
}[] = [
    { value: 'default', label: 'Default timeline' },
    { value: 'empty', label: 'Empty history' },
    { value: 'loading', label: 'Loading' },
    { value: 'error_network', label: 'Network error' },
    { value: 'next_page_error', label: 'Next-page error' },
] as const;

function toActivityHabitContext(habit?: Habit): ActivityHabitContext | null {
    if (!habit) return null;
    return {
        id: habit.id,
        name: habit.name,
        icon: habit.icon,
        color: habit.color,
        unit: habit.unit,
        allows_decimal: habit.allows_decimal,
        unit_locked: habit.unit_locked,
        status: habit.status,
        current_target: habit.current_target,
    };
}

export function ActivityHistoryPage() {
    const [viewerTimezone, setViewerTimezone] = useState('UTC');
    const [devScenario, setDevScenario] =
        useState<HistoryDevScenario>('default');

    useEffect(() => {
        let active = true;
        void getDashboardViewer().then((viewer) => {
            if (active && viewer.timezone) {
                setViewerTimezone(viewer.timezone);
            }
        });
        return () => {
            active = false;
        };
    }, []);

    const {
        filters,
        resolvedRange,
        activeFilterCount,
        updateFilters,
        clearFilters,
    } = useHistoryFilters(viewerTimezone);

    const habitsQuery = useQuery({
        queryKey: import.meta.env.DEV
            ? ['dev-preview', 'habits', 'all']
            : ['private', 'current', 'habits', 'all'],
        queryFn: ({ signal }) =>
            fetchHabitsList({
                params: { status: 'all' },
                signal,
            }),
        staleTime: 30_000,
    });

    const habits = useMemo(
        () => habitsQuery.data?.data ?? [],
        [habitsQuery.data],
    );

    const habitsById = useMemo(() => {
        const map = new Map<number, Habit>();
        for (const habit of habits) {
            map.set(habit.id, habit);
        }
        return map;
    }, [habits]);

    const trackingTimezone = habitsQuery.data?.meta?.timezone ?? viewerTimezone;

    const historyQuery = useActivityHistory({
        habitId: filters.habitId,
        from: resolvedRange.from,
        to: resolvedRange.to,
        includeArchived: filters.includeArchived,
        sort: filters.sort,
        timezone: trackingTimezone,
        limit: 12,
        enabled: filters.view === 'activities',
        devScenario,
    });

    const effectiveTimezone = historyQuery.resolvedTimezone || trackingTimezone;

    const [activeEntry, setActiveEntry] = useState<Entry | null>(null);
    const [detailsOpen, setDetailsOpen] = useState(false);
    const [editTarget, setEditTarget] = useState<Entry | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<{
        entry: Entry;
        etag: string | null;
    } | null>(null);

    const selectedHabitForPeriods =
        filters.habitId !== null
            ? (habitsById.get(filters.habitId) ?? null)
            : null;

    const handleOpenEntryDetails = (item: EntryHistoryItem) => {
        setActiveEntry(item);
        setDetailsOpen(true);
    };

    const handlePeriodDrillDown = (period: Period) => {
        if (!selectedHabitForPeriods) return;
        const range = formatHalfOpenPeriodQueryRange(
            period.starts_at,
            period.ends_at,
            effectiveTimezone,
        );
        if (range) {
            updateFilters({
                view: 'activities',
                habitId: selectedHabitForPeriods.id,
                preset: 'custom',
                from: range.from,
                to: range.to,
            });
        } else {
            updateFilters({
                view: 'activities',
                habitId: selectedHabitForPeriods.id,
            });
        }
    };

    const activeHabitContext = toActivityHabitContext(
        activeEntry ? habitsById.get(activeEntry.habit_id) : undefined,
    );
    const editHabitContext = toActivityHabitContext(
        editTarget ? habitsById.get(editTarget.habit_id) : undefined,
    );
    const deleteHabitContext = toActivityHabitContext(
        deleteTarget ? habitsById.get(deleteTarget.entry.habit_id) : undefined,
    );

    return (
        <PageContainer size="wide">
            <PageHeader
                title="Activity history"
                subtitle="Every small action counts."
                actions={
                    <SegmentedControl<HistoryViewMode>
                        ariaLabel="History view mode"
                        value={filters.view}
                        onValueChange={(nextView) =>
                            updateFilters({ view: nextView })
                        }
                        options={VIEW_OPTIONS}
                    />
                }
            />

            <div className="grid gap-6 lg:grid-cols-12">
                <aside className="lg:col-span-4 xl:col-span-4">
                    <div className="lg:sticky lg:top-6">
                        <HistoryFilters
                            filters={filters}
                            habits={habits}
                            timezone={effectiveTimezone}
                            activeFilterCount={activeFilterCount}
                            onUpdateFilters={updateFilters}
                            onClearFilters={clearFilters}
                        />
                    </div>
                </aside>

                <div className="min-w-0 lg:col-span-8 xl:col-span-8">
                    {filters.view === 'periods' ? (
                        <PeriodHistory
                            habit={selectedHabitForPeriods}
                            availableHabits={habits}
                            from={resolvedRange.from ?? ''}
                            to={resolvedRange.to ?? ''}
                            timezone={effectiveTimezone}
                            onSelectHabit={(habitId) =>
                                updateFilters({ habitId })
                            }
                            onViewActivities={handlePeriodDrillDown}
                            onResetDateRange={() =>
                                updateFilters({
                                    preset: 'all',
                                    from: '',
                                    to: '',
                                })
                            }
                        />
                    ) : historyQuery.isLoading ? (
                        <HistorySkeleton />
                    ) : historyQuery.isError ? (
                        <ErrorState
                            title="Unable to load activity history"
                            description={
                                normalizeApiError(historyQuery.error).message
                            }
                            onRetry={() => {
                                if (
                                    import.meta.env.DEV &&
                                    devScenario === 'error_network'
                                ) {
                                    setDevScenario('default');
                                }
                                void historyQuery.refetch();
                            }}
                            retrying={historyQuery.isFetching}
                        />
                    ) : historyQuery.entries.length === 0 ? (
                        <HistoryEmptyState
                            hasActiveFilters={activeFilterCount > 0}
                            onClearFilters={clearFilters}
                        />
                    ) : (
                        <div className="space-y-5">
                            <ActivityTimeline
                                groups={historyQuery.dateGroups}
                                habitsById={habitsById}
                                timezone={effectiveTimezone}
                                onSelectEntry={handleOpenEntryDetails}
                            />

                            <HistoryPagination
                                loadedCount={historyQuery.entries.length}
                                hasNextPage={historyQuery.hasNextPage}
                                isFetchingNextPage={
                                    historyQuery.isFetchingNextPage
                                }
                                isFetchNextPageError={
                                    historyQuery.isFetchNextPageError
                                }
                                onLoadMore={() => {
                                    void historyQuery.fetchNextPage();
                                }}
                            />
                        </div>
                    )}
                </div>
            </div>

            <ActivityDetailsDialog
                open={detailsOpen}
                entryId={activeEntry?.id ?? null}
                fallbackEntry={activeEntry}
                habitContext={activeHabitContext}
                timezone={effectiveTimezone}
                onClose={() => setDetailsOpen(false)}
                onEditRequest={(entry) => {
                    setDetailsOpen(false);
                    setEditTarget(entry);
                }}
                onDeleteRequest={(entry, etag) => {
                    setDetailsOpen(false);
                    setDeleteTarget({ entry, etag });
                }}
            />

            <EditActivityDialog
                open={editTarget !== null}
                entryId={editTarget?.id ?? null}
                initialEntry={editTarget}
                habitContext={editHabitContext}
                timezone={effectiveTimezone}
                onClose={() => setEditTarget(null)}
                onSuccess={({ entry }) => {
                    setActiveEntry(entry);
                }}
            />

            <DeleteActivityDialog
                open={deleteTarget !== null}
                entry={deleteTarget?.entry ?? null}
                etag={deleteTarget?.etag ?? null}
                habitContext={deleteHabitContext}
                timezone={effectiveTimezone}
                onRefreshDetails={async () => {
                    if (!deleteTarget) return null;
                    const refreshed = await fetchEntryDetails({
                        entryId: deleteTarget.entry.id,
                    });
                    setDeleteTarget({
                        entry: refreshed.entry,
                        etag: refreshed.etag,
                    });
                    return refreshed;
                }}
                onDeleted={() => {
                    setDeleteTarget(null);
                    setActiveEntry(null);
                    setEditTarget(null);
                }}
                onClose={() => setDeleteTarget(null)}
            />

            {import.meta.env.DEV ? (
                <Card
                    aria-label="Development history preview controls"
                    className="space-y-3 border-dashed p-4 sm:p-5"
                >
                    <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-foreground">
                            Development history preview scenarios
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Isolated dev-only fixture controls excluded from
                            production builds.
                        </p>
                    </div>
                    <SegmentedControl<HistoryDevScenario>
                        ariaLabel="History preview scenario"
                        value={devScenario}
                        onValueChange={(next) => setDevScenario(next)}
                        options={HISTORY_DEV_SCENARIOS}
                    />
                </Card>
            ) : null}
        </PageContainer>
    );
}
