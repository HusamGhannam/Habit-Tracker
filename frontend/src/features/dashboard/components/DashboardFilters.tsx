import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type {
    CompletionFilter,
    TrackingFrequencyFilter,
} from '@/features/dashboard/types/dashboard.types';

export interface DashboardFiltersProps {
    periodFilter: TrackingFrequencyFilter;
    completionFilter: CompletionFilter;
    onPeriodChange: (value: TrackingFrequencyFilter) => void;
    onCompletionChange: (value: CompletionFilter) => void;
    matchingCount: number;
    totalActiveCount: number;
}

const FREQUENCY_OPTIONS: readonly {
    value: TrackingFrequencyFilter;
    label: string;
}[] = [
    { value: 'all', label: 'All' },
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' },
] as const;

const COMPLETION_OPTIONS: readonly {
    value: CompletionFilter;
    label: string;
}[] = [
    { value: 'all', label: 'All' },
    { value: 'completed', label: 'Completed' },
    { value: 'incomplete', label: 'Incomplete' },
] as const;

export function DashboardFilters({
    periodFilter,
    completionFilter,
    onPeriodChange,
    onCompletionChange,
    matchingCount,
    totalActiveCount,
}: DashboardFiltersProps) {
    const isFiltered = periodFilter !== 'all' || completionFilter !== 'all';

    return (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-3">
                <SegmentedControl<TrackingFrequencyFilter>
                    ariaLabel="Filter by tracking frequency"
                    value={periodFilter}
                    onValueChange={onPeriodChange}
                    options={FREQUENCY_OPTIONS}
                />

                <SegmentedControl<CompletionFilter>
                    ariaLabel="Filter by completion status"
                    value={completionFilter}
                    onValueChange={onCompletionChange}
                    options={COMPLETION_OPTIONS}
                />
            </div>

            <p className="text-xs font-medium tabular-nums text-muted-foreground">
                {isFiltered
                    ? `Showing ${matchingCount} of ${totalActiveCount} habits`
                    : `${totalActiveCount} active ${totalActiveCount === 1 ? 'habit' : 'habits'}`}
            </p>
        </div>
    );
}
