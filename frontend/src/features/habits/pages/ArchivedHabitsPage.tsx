import { Archive } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageContainer } from '@/components/common/PageContainer';
import { PageHeader } from '@/components/common/PageHeader';
import { buttonVariants } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Skeleton } from '@/components/ui/Skeleton';
import { ArchivedHabitCard } from '@/features/habits/components/ArchivedHabitCard';
import { RestoreHabitDialog } from '@/features/habits/components/RestoreHabitDialog';
import { useArchivedHabits } from '@/features/habits/hooks/useArchivedHabits';
import type {
    ActionDevOutcome,
    ArchivedHabitsDevScenario,
    Habit,
} from '@/features/habits/types/habit.types';
import { normalizeApiError } from '@/lib/api/errors';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

const ARCHIVED_SCENARIOS: readonly {
    value: ArchivedHabitsDevScenario;
    label: string;
}[] = [
    { value: 'populated', label: 'Populated' },
    { value: 'empty', label: 'Empty' },
    { value: 'loading', label: 'Loading' },
    { value: 'error_network', label: 'Network error' },
] as const;

const ACTION_OUTCOMES: readonly {
    value: ActionDevOutcome;
    label: string;
}[] = [
    { value: 'success', label: 'Success' },
    { value: 'version_conflict', label: '409 Version conflict' },
    { value: 'network_error', label: 'Network error' },
] as const;

export function ArchivedHabitsPage() {
    const [previewScenario, setPreviewScenario] =
        useState<ArchivedHabitsDevScenario>('populated');
    const [simulatedOutcome, setSimulatedOutcome] =
        useState<ActionDevOutcome>('success');
    const [restoreTarget, setRestoreTarget] = useState<Habit | null>(null);

    const { habits, isLoading, isFetching, isError, error, refetch } =
        useArchivedHabits(previewScenario);

    return (
        <PageContainer size="wide">
            <PageHeader
                title="Archived habits"
                subtitle="Paused habits retain full historical records and can be restored whenever you want to resume tracking."
                backTo="/habits"
                backLabel="Back to habits"
            />

            {isLoading ? (
                <div
                    aria-label="Loading archived habits"
                    aria-busy="true"
                    className="grid gap-4 md:grid-cols-2"
                >
                    <Skeleton className="h-44 rounded-2xl" />
                    <Skeleton className="h-44 rounded-2xl" />
                </div>
            ) : isError ? (
                <ErrorState
                    title="Unable to load archived habits"
                    description={
                        error
                            ? normalizeApiError(error).message
                            : 'Check your connection and try again.'
                    }
                    onRetry={() => {
                        if (
                            import.meta.env.DEV &&
                            previewScenario === 'error_network'
                        ) {
                            setPreviewScenario('populated');
                        }
                        void refetch();
                    }}
                    retrying={isFetching}
                />
            ) : habits.length === 0 ? (
                <EmptyState
                    icon={
                        <Archive
                            className="h-6 w-6"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                    }
                    title="No archived habits"
                    description="Habits you pause move here with their complete history intact until you choose to restore them."
                    action={
                        <Link
                            to="/habits"
                            className={cn(
                                buttonVariants({ variant: 'outline' }),
                                'no-underline',
                            )}
                        >
                            Back to active habits
                        </Link>
                    }
                />
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {habits.map((habit) => (
                        <ArchivedHabitCard
                            key={habit.id}
                            habit={habit}
                            onRestoreRequest={(selected) =>
                                setRestoreTarget(selected)
                            }
                        />
                    ))}
                </div>
            )}

            {restoreTarget ? (
                <RestoreHabitDialog
                    open={restoreTarget !== null}
                    onClose={() => setRestoreTarget(null)}
                    habit={restoreTarget}
                    onReloadLatest={() => refetch()}
                    simulateOutcome={
                        import.meta.env.DEV ? simulatedOutcome : undefined
                    }
                />
            ) : null}

            {import.meta.env.DEV ? (
                <Card
                    aria-label="Development preview controls"
                    className="space-y-3 border-dashed p-4 sm:p-5"
                >
                    <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-foreground">
                            Development archived habits preview scenarios
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Isolated dev-only controls excluded from production
                            builds.
                        </p>
                    </div>
                    <SegmentedControl<ArchivedHabitsDevScenario>
                        ariaLabel="Archived habits preview scenario"
                        value={previewScenario}
                        onValueChange={(next) => setPreviewScenario(next)}
                        options={ARCHIVED_SCENARIOS}
                    />
                    <div className="space-y-1.5 pt-1">
                        <p className="text-xs font-medium text-muted-foreground">
                            Simulated restore outcome
                        </p>
                        <SegmentedControl<ActionDevOutcome>
                            ariaLabel="Simulated restore outcome"
                            value={simulatedOutcome}
                            onValueChange={(next) => setSimulatedOutcome(next)}
                            options={ACTION_OUTCOMES}
                        />
                    </div>
                </Card>
            ) : null}
        </PageContainer>
    );
}
