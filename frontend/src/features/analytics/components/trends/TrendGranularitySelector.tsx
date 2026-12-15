import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ANALYTICS_BUCKET_OPTIONS } from '@/features/analytics/lib/analyticsFormatting';
import type { AnalyticsTrendBucket } from '@/features/analytics/types/analytics.types';

export interface TrendGranularitySelectorProps {
    value: AnalyticsTrendBucket;
    onChange: (bucket: AnalyticsTrendBucket) => void;
}

export function TrendGranularitySelector({
    value,
    onChange,
}: TrendGranularitySelectorProps) {
    return (
        <SegmentedControl
            ariaLabel="Trend time bucket"
            options={ANALYTICS_BUCKET_OPTIONS}
            value={value}
            onValueChange={onChange}
        />
    );
}
