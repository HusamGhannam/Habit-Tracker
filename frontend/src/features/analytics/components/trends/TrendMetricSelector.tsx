import { HelpCircle } from 'lucide-react';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Tooltip } from '@/components/ui/Tooltip';

export type PerformanceTrendMetricFilter =
    | 'all'
    | 'participation_rate'
    | 'completion_rate'
    | 'average_normalized_progress';

const METRIC_OPTIONS: readonly {
    value: PerformanceTrendMetricFilter;
    label: string;
}[] = [
    { value: 'all', label: 'All metrics' },
    { value: 'participation_rate', label: 'Participation' },
    { value: 'completion_rate', label: 'Completion' },
    { value: 'average_normalized_progress', label: 'Avg progress' },
];

export interface TrendMetricSelectorProps {
    value: PerformanceTrendMetricFilter;
    onChange: (next: PerformanceTrendMetricFilter) => void;
}

export function TrendMetricSelector({
    value,
    onChange,
}: TrendMetricSelectorProps) {
    return (
        <div className="flex flex-wrap items-center gap-1.5">
            <SegmentedControl
                ariaLabel="Performance trend metric"
                options={METRIC_OPTIONS}
                value={value}
                onValueChange={onChange}
            />
            <Tooltip content="Participation: eligible finished periods with at least 1 entry. Completion: periods reaching 100%+. Avg progress: mean period completion capped at 100%.">
                <button
                    type="button"
                    aria-label="Explain trend performance metrics"
                    className="inline-flex h-7 w-7 cursor-help items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
            </Tooltip>
        </div>
    );
}
