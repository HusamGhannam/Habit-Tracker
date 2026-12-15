import { ArrowLeft, SearchX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageContainer } from '@/components/common/PageContainer';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs, type TabItem } from '@/components/ui/Tabs';
import { getDashboardViewer } from '@/features/dashboard/api/dashboardApi';
import { fetchEntryDetails } from '@/features/entries/api/entriesApi';
import { ActivityDetailsDialog } from '@/features/entries/components/ActivityDetailsDialog';
import { DeleteActivityDialog } from '@/features/entries/components/DeleteActivityDialog';
import { EditActivityDialog } from '@/features/entries/components/EditActivityDialog';
import { QuickLogSheet } from '@/features/entries/components/QuickLogSheet';
import type {
    ActivityHabitContext,
    Entry,
} from '@/features/entries/types/entry.types';
import { ArchiveHabitDialog } from '@/features/habits/components/ArchiveHabitDialog';
import { HabitDetailsHeader } from '@/features/habits/components/HabitDetailsHeader';
import { HabitStatusHistory } from '@/features/habits/components/HabitStatusHistory';
import { RestoreHabitDialog } from '@/features/habits/components/RestoreHabitDialog';
import {
    useHabitBoundaryRefresh,
    useHabitDetails,
    useHabitStatusHistory,
} from '@/features/habits/hooks/useHabitDetails';
import type {
    ActionDevOutcome,
    EntryHistoryItem,
    HabitDetailsDevScenario,
} from '@/features/habits/types/habit.types';
import { RecentActivityPreview } from '@/features/history/components/RecentActivityPreview';
import { useRecentHabitEntries } from '@/features/history/hooks/useRecentHabitEntries';
import { HabitPerformanceSummary } from '@/features/performance/components/HabitPerformanceSummary';
import { HistoricalStreakRecords } from '@/features/performance/components/HistoricalStreakRecords';
import { LifetimeStatistics } from '@/features/performance/components/LifetimeStatistics';
import { StreakOverview } from '@/features/performance/components/StreakOverview';
import {
    useHabitLifetimeMetrics,
    useHabitProgress,
} from '@/features/performance/hooks/useHabitPerformance';
import { ChangeTargetDialog } from '@/features/targets/components/ChangeTargetDialog';
import { CurrentTargetCard } from '@/features/targets/components/CurrentTargetCard';
import { PendingTargetCard } from '@/features/targets/components/PendingTargetCard';
import { TargetHistory } from '@/features/targets/components/TargetHistory';
import { useHabitTargets } from '@/features/targets/hooks/useHabitTargets';
import { normalizeApiError } from '@/lib/api/errors';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

type HabitDetailsTab = 'overview' | 'targets' | 'activity';

const VALID_TABS = new Set<HabitDetailsTab>([
    'overview',
    'targets',
    'activity',
]);

const DEV_SCENARIOS: readonly {
    value: HabitDetailsDevScenario;
    label: string;
}[] = [
    { value: 'default', label: 'Daily active' },
    { value: 'weekly_completed', label: 'Weekly + multi streaks' },
    { value: 'monthly_exceeded', label: '150% exceeded' },
    { value: 'pending_target', label: 'Pending target' },
    { value: 'partial_period', label: 'Partial period' },
    { value: 'insufficient_data', label: 'Insufficient data' },
    { value: 'archived', label: 'Archived' },
    { value: 'loading', label: 'Loading' },
    { value: 'not_found', label: '404' },
    { value: 'error_network', label: 'Network error' },
] as const;

const DEV_OUTCOMES: readonly {
    value: ActionDevOutcome;
    label: string;
}[] = [
    { value: 'success', label: 'Success' },
    { value: 'version_conflict', label: '409 Version conflict' },
    { value: 'network_error', label: 'Network error' },
] as const;

function HabitDetailsSkeleton() {
    return (
        <div
            aria-label="Loading habit details"
            aria-busy="true"
            className="space-y-6"
        >
            <div className="space-y-3">
                <Skeleton className="h-9 w-36 rounded-lg" />
                <div className="flex items-start gap-3.5">
                    <Skeleton className="h-12 w-12 rounded-2xl" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-7 w-56 rounded-lg" />
                        <Skeleton className="h-4 w-72 rounded-md" />
                    </div>
                </div>
            </div>
            <Skeleton className="h-11 w-full max-w-sm rounded-lg" />
            <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-7">
                    <Skeleton className="h-44 rounded-2xl" />
                    <Skeleton className="h-40 rounded-2xl" />
                </div>
                <div className="space-y-4 lg:col-span-5">
                    <Skeleton className="h-36 rounded-2xl" />
                    <Skeleton className="h-44 rounded-2xl" />
                </div>
            </div>
        </div>
    );
}

export function HabitDetailsPage() {
    const { habitId: habitIdParam = '' } = useParams();
    const [searchParams, setSearchParams] = useSearchParams();

    const rawTab = searchParams.get('tab');
    const activeTab: HabitDetailsTab =
        rawTab && VALID_TABS.has(rawTab as HabitDetailsTab)
            ? (rawTab as HabitDetailsTab)
            : 'overview';

    const parsedId = Number.parseInt(habitIdParam, 10);
    const isValidHabitId =
        Number.isInteger(parsedId) &&
        parsedId > 0 &&
        String(parsedId) === habitIdParam.trim();

    const [previewScenario, setPreviewScenario] =
        useState<HabitDetailsDevScenario>('default');
    const [simulatedOutcome, setSimulatedOutcome] =
        useState<ActionDevOutcome>('success');
    const [viewerTimezone, setViewerTimezone] = useState('UTC');

    const [quickLogOpen, setQuickLogOpen] = useState(false);
    const [changeTargetOpen, setChangeTargetOpen] = useState(false);
    const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
    const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
    const [inspectedEntry, setInspectedEntry] = useState<Entry | null>(null);
    const [entryDetailsOpen, setEntryDetailsOpen] = useState(false);
    const [editEntryTarget, setEditEntryTarget] = useState<Entry | null>(null);
    const [deleteEntryTarget, setDeleteEntryTarget] = useState<{
        entry: Entry;
        etag: string | null;
    } | null>(null);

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

    const detailsQuery = useHabitDetails(parsedId, {
        enabled: isValidHabitId,
        previewScenario,
    });

    const details = detailsQuery.data?.data ?? null;
    const habit = details?.habit ?? null;

    useHabitBoundaryRefresh(parsedId, details);

    const statusHistoryQuery = useHabitStatusHistory(parsedId, {
        enabled: isValidHabitId && Boolean(details),
        previewScenario,
    });

    const progressQuery = useHabitProgress(parsedId, {
        enabled: isValidHabitId && habit?.status === 'active',
        previewScenario,
    });

    const metricsQuery = useHabitLifetimeMetrics(parsedId, {
        enabled: isValidHabitId && Boolean(details),
        previewScenario,
    });

    const targetsQuery = useHabitTargets(parsedId, {
        enabled:
            isValidHabitId &&
            Boolean(details) &&
            (activeTab === 'targets' || changeTargetOpen),
        previewScenario,
    });

    const entriesQuery = useRecentHabitEntries({
        habitId: parsedId,
        limit: activeTab === 'activity' ? 10 : 5,
        enabled:
            isValidHabitId &&
            Boolean(details) &&
            (activeTab === 'overview' || activeTab === 'activity'),
        previewScenario,
    });

    const trackingTimezone =
        detailsQuery.data?.meta?.timezone ??
        targetsQuery.data?.meta?.timezone ??
        viewerTimezone;

    const handleTabChange = (nextTab: HabitDetailsTab) => {
        setSearchParams(
            (prev) => {
                const updated = new URLSearchParams(prev);
                if (nextTab === 'overview') {
                    updated.delete('tab');
                } else {
                    updated.set('tab', nextTab);
                }
                return updated;
            },
            { replace: true },
        );
    };

    const devControls = import.meta.env.DEV ? (
        <Card
            aria-label="Development preview controls"
            className="space-y-3 border-dashed p-4 sm:p-5"
        >
            <div className="space-y-0.5">
                <p className="text-xs font-semibold text-foreground">
                    Development habit details preview scenarios
                </p>
                <p className="text-xs text-muted-foreground">
                    Isolated dev-only fixture controls excluded from production
                    builds.
                </p>
            </div>
            <SegmentedControl<HabitDetailsDevScenario>
                ariaLabel="Habit details preview scenario"
                value={previewScenario}
                onValueChange={(next) => setPreviewScenario(next)}
                options={DEV_SCENARIOS}
            />
            <div className="space-y-1.5 pt-1">
                <p className="text-xs font-medium text-muted-foreground">
                    Simulated mutation outcome (target change, archive, restore)
                </p>
                <SegmentedControl<ActionDevOutcome>
                    ariaLabel="Simulated action outcome"
                    value={simulatedOutcome}
                    onValueChange={(next) => setSimulatedOutcome(next)}
                    options={DEV_OUTCOMES}
                />
            </div>
        </Card>
    ) : null;

    if (!isValidHabitId) {
        return (
            <PageContainer size="wide">
                <div className="flex min-h-11 items-center">
                    <Link
                        to="/habits"
                        className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground no-underline transition-colors hover:bg-surface-hover hover:text-foreground"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Back to habits</span>
                    </Link>
                </div>
                <EmptyState
                    icon={
                        <SearchX
                            className="h-6 w-6"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                    }
                    title="Habit not found"
                    description="The habit link is invalid or no longer available."
                    action={
                        <Link
                            to="/habits"
                            className={cn(
                                buttonVariants({ variant: 'primary' }),
                                'no-underline',
                            )}
                        >
                            Back to habits
                        </Link>
                    }
                />
                {devControls}
            </PageContainer>
        );
    }

    if (detailsQuery.isLoading) {
        return (
            <PageContainer size="wide">
                <HabitDetailsSkeleton />
                {devControls}
            </PageContainer>
        );
    }

    if (detailsQuery.isError) {
        const normalized = normalizeApiError(detailsQuery.error);
        const isNotFound = normalized.status === 404;

        return (
            <PageContainer size="wide">
                <div className="flex min-h-11 items-center">
                    <Link
                        to="/habits"
                        className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground no-underline transition-colors hover:bg-surface-hover hover:text-foreground"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Back to habits</span>
                    </Link>
                </div>

                {isNotFound ? (
                    <EmptyState
                        icon={
                            <SearchX
                                className="h-6 w-6"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                        }
                        title="Habit not found"
                        description="This habit doesn’t exist or is not accessible from your account."
                        action={
                            <div className="flex flex-wrap items-center justify-center gap-3">
                                <Link
                                    to="/habits"
                                    className={cn(
                                        buttonVariants({ variant: 'primary' }),
                                        'no-underline',
                                    )}
                                >
                                    Back to habits
                                </Link>
                                <Link
                                    to="/habits/archived"
                                    className={cn(
                                        buttonVariants({ variant: 'outline' }),
                                        'no-underline',
                                    )}
                                >
                                    View archived habits
                                </Link>
                            </div>
                        }
                    />
                ) : (
                    <ErrorState
                        title="Unable to load habit"
                        description={normalized.message}
                        onRetry={() => {
                            if (
                                import.meta.env.DEV &&
                                previewScenario === 'error_network'
                            ) {
                                setPreviewScenario('default');
                            }
                            void detailsQuery.refetch();
                        }}
                        retrying={detailsQuery.isFetching}
                    />
                )}
                {devControls}
            </PageContainer>
        );
    }

    if (!details || !habit) {
        return null;
    }

    const isArchived = habit.status === 'archived';
    const statusEvents = statusHistoryQuery.data?.data ?? [];
    const startedAtIso =
        statusEvents[0]?.effective_at ?? habit.current_target.effective_from;

    const tabItems: TabItem<HabitDetailsTab>[] = [
        {
            value: 'overview',
            label: 'Overview',
            content: (
                <div className="grid gap-6 lg:grid-cols-12">
                    <div className="space-y-6 lg:col-span-7">
                        <HabitPerformanceSummary
                            habit={habit}
                            summary={details.summary}
                            currentPeriodDetails={
                                progressQuery.data?.data?.period ?? null
                            }
                            timezone={trackingTimezone}
                        />

                        <StreakOverview
                            streaks={details.streaks.current}
                            period={details.summary.period}
                            isArchived={isArchived}
                        />

                        <HistoricalStreakRecords
                            longest={details.streaks.longest}
                        />

                        <RecentActivityPreview
                            habitId={habit.id}
                            entries={entriesQuery.data?.data ?? []}
                            timezone={trackingTimezone}
                            isArchived={isArchived}
                            isLoading={entriesQuery.isLoading}
                            isError={entriesQuery.isError}
                            onSelectEntry={(item: EntryHistoryItem) => {
                                setInspectedEntry(item);
                                setEntryDetailsOpen(true);
                            }}
                            onRetry={() => {
                                void entriesQuery.refetch();
                            }}
                        />
                    </div>

                    <div className="space-y-6 lg:col-span-5">
                        <CurrentTargetCard
                            target={habit.current_target}
                            unit={habit.unit}
                            timezone={trackingTimezone}
                            isArchived={isArchived}
                            onChangeTarget={() => setChangeTargetOpen(true)}
                        />

                        {habit.pending_target ? (
                            <PendingTargetCard
                                pendingTarget={habit.pending_target}
                                currentTarget={habit.current_target}
                                unit={habit.unit}
                                timezone={trackingTimezone}
                                isArchived={isArchived}
                                onReplaceTarget={() =>
                                    setChangeTargetOpen(true)
                                }
                            />
                        ) : null}

                        <LifetimeStatistics
                            habitId={habit.id}
                            unit={habit.unit}
                            metrics={metricsQuery.data?.data ?? null}
                            lifetimeAmountFallback={details.lifetime_amount}
                            isLoading={metricsQuery.isLoading}
                        />

                        <HabitStatusHistory
                            events={statusEvents}
                            timezone={trackingTimezone}
                            isLoading={statusHistoryQuery.isLoading}
                        />
                    </div>
                </div>
            ),
        },
        {
            value: 'targets',
            label: 'Targets',
            content: (
                <div className="grid gap-6 lg:grid-cols-12">
                    <div className="space-y-6 lg:col-span-5">
                        <CurrentTargetCard
                            target={
                                targetsQuery.data?.data.current ??
                                habit.current_target
                            }
                            unit={habit.unit}
                            timezone={trackingTimezone}
                            isArchived={isArchived}
                            onChangeTarget={() => setChangeTargetOpen(true)}
                        />

                        {(targetsQuery.data?.data.pending ??
                        habit.pending_target) ? (
                            <PendingTargetCard
                                pendingTarget={
                                    (targetsQuery.data?.data.pending ??
                                        habit.pending_target)!
                                }
                                currentTarget={
                                    targetsQuery.data?.data.current ??
                                    habit.current_target
                                }
                                unit={habit.unit}
                                timezone={trackingTimezone}
                                isArchived={isArchived}
                                onReplaceTarget={() =>
                                    setChangeTargetOpen(true)
                                }
                            />
                        ) : null}
                    </div>

                    <div className="lg:col-span-7">
                        {targetsQuery.isError ? (
                            <ErrorState
                                title="Unable to load target history"
                                description={
                                    normalizeApiError(targetsQuery.error)
                                        .message
                                }
                                onRetry={() => {
                                    void targetsQuery.refetch();
                                }}
                                retrying={targetsQuery.isFetching}
                            />
                        ) : (
                            <TargetHistory
                                current={
                                    targetsQuery.data?.data.current ??
                                    habit.current_target
                                }
                                pending={
                                    targetsQuery.data?.data.pending ??
                                    habit.pending_target
                                }
                                history={targetsQuery.data?.data.history ?? []}
                                unit={habit.unit}
                                timezone={trackingTimezone}
                                isLoading={targetsQuery.isLoading}
                            />
                        )}
                    </div>
                </div>
            ),
        },
        {
            value: 'activity',
            label: 'Activity',
            content: (
                <div className="grid gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-7">
                        <RecentActivityPreview
                            habitId={habit.id}
                            entries={entriesQuery.data?.data ?? []}
                            timezone={trackingTimezone}
                            isArchived={isArchived}
                            isLoading={entriesQuery.isLoading}
                            isError={entriesQuery.isError}
                            showPeriodHistoryLink
                            onSelectEntry={(item: EntryHistoryItem) => {
                                setInspectedEntry(item);
                                setEntryDetailsOpen(true);
                            }}
                            onRetry={() => {
                                void entriesQuery.refetch();
                            }}
                        />
                    </div>
                    <div className="lg:col-span-5">
                        <HabitStatusHistory
                            events={statusEvents}
                            timezone={trackingTimezone}
                            isLoading={statusHistoryQuery.isLoading}
                        />
                    </div>
                </div>
            ),
        },
    ];

    return (
        <PageContainer size="wide">
            <HabitDetailsHeader
                habit={habit}
                startedAtIso={startedAtIso}
                timezone={trackingTimezone}
                onLogActivity={
                    isArchived ? undefined : () => setQuickLogOpen(true)
                }
                onChangeTarget={() => setChangeTargetOpen(true)}
                onArchiveRequest={() => setArchiveDialogOpen(true)}
                onRestoreRequest={() => setRestoreDialogOpen(true)}
            />

            {isArchived ? (
                <InlineAlert
                    tone="info"
                    title="This habit is archived"
                    description="Activity logging, target scheduling, and editing are paused while this habit is archived. All past entries, streaks, and target history remain read-only."
                    action={
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setRestoreDialogOpen(true)}
                        >
                            Restore habit
                        </Button>
                    }
                />
            ) : null}

            <Tabs
                ariaLabel="Habit details sections"
                items={tabItems}
                value={activeTab}
                onValueChange={handleTabChange}
            />

            <ChangeTargetDialog
                open={changeTargetOpen}
                onClose={() => setChangeTargetOpen(false)}
                habit={habit}
                timezone={trackingTimezone}
                onReloadLatest={() => detailsQuery.refetch()}
                simulateOutcome={
                    import.meta.env.DEV ? simulatedOutcome : undefined
                }
            />

            <ArchiveHabitDialog
                open={archiveDialogOpen}
                onClose={() => setArchiveDialogOpen(false)}
                habit={habit}
                onReloadLatest={() => detailsQuery.refetch()}
                simulateOutcome={
                    import.meta.env.DEV ? simulatedOutcome : undefined
                }
            />

            <RestoreHabitDialog
                open={restoreDialogOpen}
                onClose={() => setRestoreDialogOpen(false)}
                habit={habit}
                onReloadLatest={() => detailsQuery.refetch()}
                simulateOutcome={
                    import.meta.env.DEV ? simulatedOutcome : undefined
                }
            />

            <QuickLogSheet
                open={!isArchived && quickLogOpen}
                habit={
                    isArchived
                        ? null
                        : {
                              id: habit.id,
                              name: habit.name,
                              icon: habit.icon,
                              color: habit.color,
                              unit: habit.unit,
                              unit_locked: habit.unit_locked,
                              allows_decimal: habit.allows_decimal,
                              version: habit.version,
                              status: habit.status,
                              target: habit.current_target,
                              period: details.summary.period,
                              progress: details.summary.progress,
                          }
                }
                timezone={trackingTimezone}
                previewScenario={
                    import.meta.env.DEV ? previewScenario : undefined
                }
                onHabitUpdated={() =>
                    Promise.all([
                        detailsQuery.refetch(),
                        progressQuery.refetch(),
                        entriesQuery.refetch(),
                        metricsQuery.refetch(),
                    ])
                }
                onClose={() => setQuickLogOpen(false)}
            />

            {(() => {
                const activityHabitContext: ActivityHabitContext = {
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

                const refreshHabitWorkspace = () =>
                    Promise.all([
                        detailsQuery.refetch(),
                        progressQuery.refetch(),
                        entriesQuery.refetch(),
                        metricsQuery.refetch(),
                    ]);

                return (
                    <>
                        <ActivityDetailsDialog
                            open={entryDetailsOpen}
                            entryId={inspectedEntry?.id ?? null}
                            fallbackEntry={inspectedEntry}
                            habitContext={activityHabitContext}
                            timezone={trackingTimezone}
                            onClose={() => setEntryDetailsOpen(false)}
                            onEditRequest={(entry) => {
                                setEntryDetailsOpen(false);
                                setEditEntryTarget(entry);
                            }}
                            onDeleteRequest={(entry, etag) => {
                                setEntryDetailsOpen(false);
                                setDeleteEntryTarget({ entry, etag });
                            }}
                        />

                        <EditActivityDialog
                            open={editEntryTarget !== null}
                            entryId={editEntryTarget?.id ?? null}
                            initialEntry={editEntryTarget}
                            habitContext={activityHabitContext}
                            timezone={trackingTimezone}
                            onClose={() => setEditEntryTarget(null)}
                            onSuccess={({ entry }) => {
                                setInspectedEntry(entry);
                                void refreshHabitWorkspace();
                            }}
                        />

                        <DeleteActivityDialog
                            open={deleteEntryTarget !== null}
                            entry={deleteEntryTarget?.entry ?? null}
                            etag={deleteEntryTarget?.etag ?? null}
                            habitContext={activityHabitContext}
                            timezone={trackingTimezone}
                            onRefreshDetails={async () => {
                                if (!deleteEntryTarget) return null;
                                const refreshed = await fetchEntryDetails({
                                    entryId: deleteEntryTarget.entry.id,
                                });
                                setDeleteEntryTarget({
                                    entry: refreshed.entry,
                                    etag: refreshed.etag,
                                });
                                return refreshed;
                            }}
                            onDeleted={() => {
                                setDeleteEntryTarget(null);
                                setInspectedEntry(null);
                                setEditEntryTarget(null);
                                void refreshHabitWorkspace();
                            }}
                            onClose={() => setDeleteEntryTarget(null)}
                        />
                    </>
                );
            })()}

            {devControls}
        </PageContainer>
    );
}
