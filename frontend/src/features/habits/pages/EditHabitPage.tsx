import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ErrorState } from '@/components/common/ErrorState';
import { PageContainer } from '@/components/common/PageContainer';
import { PageHeader } from '@/components/common/PageHeader';
import { Card } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Skeleton, SkeletonCard } from '@/components/ui/Skeleton';
import { HabitForm } from '@/features/habits/components/HabitForm';
import { useHabitForm } from '@/features/habits/hooks/useHabitForm';
import type {
    HabitFormDevScenario,
    HabitSubmitDevOutcome,
} from '@/features/habits/types/habit.types';

const DEV_LOAD_SCENARIOS: readonly {
    value: HabitFormDevScenario;
    label: string;
}[] = [
    { value: 'default', label: 'Locked unit' },
    { value: 'unlocked', label: 'Unlocked unit' },
    { value: 'pending_target', label: 'Pending target' },
    { value: 'archived', label: 'Archived' },
    { value: 'loading', label: 'Loading' },
    { value: 'error_network', label: 'Load error' },
    { value: 'not_found', label: 'Not found' },
] as const;

const DEV_SUBMIT_OUTCOMES: readonly {
    value: HabitSubmitDevOutcome;
    label: string;
}[] = [
    { value: 'success', label: 'Save succeeds' },
    { value: 'version_conflict', label: 'Version conflict' },
    { value: 'unit_locked', label: 'Unit locked' },
    { value: 'validation_error', label: 'Validation error' },
    { value: 'network_error', label: 'Network error' },
] as const;

function EditHabitSkeleton() {
    return (
        <div
            aria-label="Loading habit editor"
            aria-busy="true"
            className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8"
        >
            <div className="space-y-6 lg:col-span-7">
                <Card className="space-y-4 p-6">
                    <Skeleton className="h-6 w-36" />
                    <Skeleton className="h-11 w-full" />
                    <Skeleton className="h-24 w-full" />
                </Card>
                <Card className="space-y-4 p-6">
                    <Skeleton className="h-6 w-44" />
                    <Skeleton className="h-20 w-full" />
                </Card>
            </div>
            <div className="lg:col-span-5">
                <SkeletonCard />
            </div>
        </div>
    );
}

export function EditHabitPage() {
    const { habitId = '1' } = useParams();
    const numericId = Number.parseInt(habitId, 10);
    const isValidNumericId = Number.isInteger(numericId) && numericId > 0;

    const [previewScenario, setPreviewScenario] =
        useState<HabitFormDevScenario>('default');
    const [submitOutcome, setSubmitOutcome] =
        useState<HabitSubmitDevOutcome>('success');

    const controller = useHabitForm({
        mode: 'edit',
        habitId: isValidNumericId ? numericId : undefined,
        previewScenario,
        submitOutcome,
    });

    const renderContent = () => {
        if (!isValidNumericId) {
            return (
                <ErrorState
                    title="Habit not found"
                    description="The requested habit identifier is invalid or no longer available."
                    action={
                        <Link
                            to="/habits"
                            className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground no-underline"
                        >
                            Return to habits
                        </Link>
                    }
                />
            );
        }

        if (controller.isLoadingDetails) {
            return <EditHabitSkeleton />;
        }

        if (controller.detailsError) {
            const isNotFound = controller.detailsError.status === 404;
            return (
                <ErrorState
                    title={
                        isNotFound ? 'Habit not found' : 'Could not load habit'
                    }
                    description={controller.detailsError.message}
                    onRetry={
                        isNotFound
                            ? undefined
                            : () => {
                                  if (import.meta.env.DEV) {
                                      setPreviewScenario('default');
                                  }
                                  void controller.refetchDetails();
                              }
                    }
                    action={
                        isNotFound ? (
                            <Link
                                to="/habits"
                                className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground no-underline"
                            >
                                Return to habits
                            </Link>
                        ) : undefined
                    }
                />
            );
        }

        if (!controller.loadedDetails) {
            return null;
        }

        return <HabitForm mode="edit" controller={controller} />;
    };

    return (
        <PageContainer size="default" className="space-y-6">
            <PageHeader
                title={
                    controller.loadedDetails
                        ? `Edit habit · ${controller.loadedDetails.habit.name}`
                        : 'Edit habit'
                }
                subtitle="Update your habit details and appearance without altering historical targets."
            />

            {renderContent()}

            {import.meta.env.DEV ? (
                <Card
                    aria-label="Development edit preview controls"
                    className="space-y-4 border-dashed p-4 sm:p-5"
                >
                    <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-foreground">
                            Development edit scenario controls
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Dev-only fixture switcher excluded from production
                            builds.
                        </p>
                    </div>
                    <div className="space-y-2">
                        <p className="text-xs font-medium text-muted-foreground">
                            Loaded habit state
                        </p>
                        <SegmentedControl<HabitFormDevScenario>
                            ariaLabel="Edit habit preview scenario"
                            value={previewScenario}
                            onValueChange={setPreviewScenario}
                            options={DEV_LOAD_SCENARIOS}
                        />
                    </div>
                    <div className="space-y-2">
                        <p className="text-xs font-medium text-muted-foreground">
                            Save outcome simulation
                        </p>
                        <SegmentedControl<HabitSubmitDevOutcome>
                            ariaLabel="Edit submission simulation"
                            value={submitOutcome}
                            onValueChange={setSubmitOutcome}
                            options={DEV_SUBMIT_OUTCOMES}
                        />
                    </div>
                </Card>
            ) : null}
        </PageContainer>
    );
}
