import { useEffect, useState } from 'react';
import { PageContainer } from '@/components/common/PageContainer';
import { PageSection } from '@/components/common/PageSection';
import { Card } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { getDashboardViewer } from '@/features/dashboard/api/dashboardApi';
import { DashboardEmptyState } from '@/features/dashboard/components/DashboardEmptyState';
import { DashboardErrorState } from '@/features/dashboard/components/DashboardErrorState';
import { DashboardFilters } from '@/features/dashboard/components/DashboardFilters';
import { DashboardHeader } from '@/features/dashboard/components/DashboardHeader';
import {
    DashboardSkeleton,
    HabitGridSkeleton,
} from '@/features/dashboard/components/DashboardSkeleton';
import { HabitGrid } from '@/features/dashboard/components/HabitGrid';
import { OverallProgress } from '@/features/dashboard/components/OverallProgress';
import { useDashboard } from '@/features/dashboard/hooks/useDashboard';
import type {
    CompletionFilter,
    DashboardPreviewScenario,
    HabitSummary,
    TrackingFrequencyFilter,
} from '@/features/dashboard/types/dashboard.types';
import { QuickLogSheet } from '@/features/entries/components/QuickLogSheet';
import { HabitOrderDialog } from '@/features/habits/components/HabitOrderDialog';

const PREVIEW_SCENARIOS: readonly {
    value: DashboardPreviewScenario;
    label: string;
}[] = [
    { value: 'populated', label: 'Populated' },
    { value: 'loading', label: 'Loading' },
    { value: 'empty_new_user', label: 'New user' },
    { value: 'empty_archived', label: 'All archived' },
    { value: 'error_network', label: 'Network error' },
    { value: 'error_server', label: 'Server error' },
    { value: 'error_unauthenticated', label: 'Session expired' },
] as const;

export function DashboardPage() {
    const [periodFilter, setPeriodFilter] =
        useState<TrackingFrequencyFilter>('all');
    const [completionFilter, setCompletionFilter] =
        useState<CompletionFilter>('all');
    const [previewScenario, setPreviewScenario] =
        useState<DashboardPreviewScenario>('populated');
    const [quickLogHabit, setQuickLogHabit] = useState<HabitSummary | null>(
        null,
    );
    const [orderDialogOpen, setOrderDialogOpen] = useState(false);
    const [viewer, setViewer] = useState<{ name: string; timezone: string }>({
        name: 'there',
        timezone: 'UTC',
    });

    useEffect(() => {
        let active = true;
        void getDashboardViewer().then((resolved) => {
            if (active) {
                setViewer(resolved);
            }
        });
        return () => {
            active = false;
        };
    }, []);

    const {
        data,
        meta,
        isLoading,
        isUpdatingFilters,
        isFetching,
        isError,
        error,
        refetch,
    } = useDashboard({
        periodFilter,
        completionFilter,
        previewScenario,
    });

    const trackingTimezone = meta?.timezone ?? viewer.timezone;
    const hasActiveFilters =
        periodFilter !== 'all' || completionFilter !== 'all';

    const activeQuickLogHabit =
        quickLogHabit && data
            ? (data.habits.find((item) => item.id === quickLogHabit.id) ??
              quickLogHabit)
            : quickLogHabit;

    const clearFilters = () => {
        setPeriodFilter('all');
        setCompletionFilter('all');
    };

    const renderBody = () => {
        if (isLoading) {
            return <DashboardSkeleton />;
        }

        if (isError) {
            return (
                <>
                    <DashboardHeader
                        userName={viewer.name}
                        trackingTimezone={trackingTimezone}
                    />
                    <DashboardErrorState
                        error={error}
                        retrying={isFetching}
                        onRetry={() => {
                            if (import.meta.env.DEV) {
                                setPreviewScenario('populated');
                            }
                            void refetch();
                        }}
                    />
                </>
            );
        }

        if (!data) {
            return null;
        }

        const { summary, habits } = data;
        const showFilters = summary.active_habits > 0;

        return (
            <>
                <DashboardHeader
                    userName={viewer.name}
                    trackingTimezone={trackingTimezone}
                    canReorder={summary.active_habits > 1}
                    onReorderClick={() => setOrderDialogOpen(true)}
                />

                <OverallProgress
                    summary={summary}
                    hasActiveFilters={hasActiveFilters}
                />

                {showFilters ? (
                    <DashboardFilters
                        periodFilter={periodFilter}
                        completionFilter={completionFilter}
                        onPeriodChange={setPeriodFilter}
                        onCompletionChange={setCompletionFilter}
                        matchingCount={habits.length}
                        totalActiveCount={summary.active_habits}
                    />
                ) : null}

                <PageSection
                    title={
                        isUpdatingFilters || habits.length > 0
                            ? 'Active habits'
                            : undefined
                    }
                >
                    {isUpdatingFilters ? (
                        <HabitGridSkeleton
                            count={3}
                            label="Updating filtered habits"
                        />
                    ) : habits.length > 0 ? (
                        <HabitGrid
                            habits={habits}
                            onQuickLog={(habit) => setQuickLogHabit(habit)}
                        />
                    ) : hasActiveFilters && summary.active_habits > 0 ? (
                        <DashboardEmptyState
                            kind="filtered"
                            onClearFilters={clearFilters}
                        />
                    ) : import.meta.env.DEV &&
                      previewScenario === 'empty_archived' ? (
                        <DashboardEmptyState kind="archived" />
                    ) : (
                        <DashboardEmptyState kind="new_user" />
                    )}
                </PageSection>
            </>
        );
    };

    return (
        <PageContainer size="wide">
            {renderBody()}

            {import.meta.env.DEV ? (
                <Card
                    aria-label="Development preview controls"
                    className="space-y-3 border-dashed p-4 sm:p-5"
                >
                    <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-foreground">
                            Development dashboard preview scenarios
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Isolated dev-only fixture switcher excluded from
                            production builds.
                        </p>
                    </div>
                    <SegmentedControl<DashboardPreviewScenario>
                        ariaLabel="Dashboard preview scenario"
                        value={previewScenario}
                        onValueChange={(next) => {
                            setPreviewScenario(next);
                        }}
                        options={PREVIEW_SCENARIOS}
                    />
                </Card>
            ) : null}

            <QuickLogSheet
                open={activeQuickLogHabit !== null}
                habit={activeQuickLogHabit}
                timezone={trackingTimezone}
                onClose={() => setQuickLogHabit(null)}
            />
            <HabitOrderDialog
                open={orderDialogOpen}
                onClose={() => setOrderDialogOpen(false)}
            />
        </PageContainer>
    );
}
