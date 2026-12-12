import { CircularProgress } from '@/components/habits/CircularProgress';
import { Card } from '@/components/ui/Card';
import type { DashboardSummary } from '@/features/dashboard/types/dashboard.types';

export interface OverallProgressProps {
    summary: DashboardSummary;
    hasActiveFilters: boolean;
}

export function OverallProgress({
    summary,
    hasActiveFilters,
}: OverallProgressProps) {
    const { active_habits, completed_habits, overall_progress } = summary;
    const remainingHabits = Math.max(0, active_habits - completed_habits);
    const hasHabits = active_habits > 0;

    return (
        <Card className="p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4 sm:gap-5">
                    <CircularProgress
                        percentage={hasHabits ? overall_progress : null}
                        size={80}
                        strokeWidth={7}
                        label="Overall habit progress"
                    />
                    <div className="min-w-0 space-y-1">
                        <p className="text-xs font-medium text-muted-foreground">
                            Overall progress
                        </p>
                        <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                            {hasHabits ? (
                                <span className="tabular-nums">
                                    {completed_habits} of {active_habits}{' '}
                                    {active_habits === 1 ? 'target' : 'targets'}{' '}
                                    achieved
                                </span>
                            ) : (
                                'No active habits yet'
                            )}
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            {hasHabits ? (
                                <span className="tabular-nums">
                                    {remainingHabits}{' '}
                                    {remainingHabits === 1 ? 'habit' : 'habits'}{' '}
                                    remaining · Equal weight per active habit
                                </span>
                            ) : (
                                'Create a habit to start tracking your current period.'
                            )}
                        </p>
                    </div>
                </div>

                {hasActiveFilters && hasHabits ? (
                    <p className="text-xs font-medium text-muted-foreground sm:text-right">
                        Summary reflects all {active_habits} active habits
                    </p>
                ) : null}
            </div>
        </Card>
    );
}
