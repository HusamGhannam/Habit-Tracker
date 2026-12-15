import { Calendar } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils/cn';

export type TrackingFrequency = 'daily' | 'weekly' | 'monthly';
export type PeriodQualifier = 'ongoing' | 'partial' | 'finished';

export interface PeriodBadgeProps {
    frequency: TrackingFrequency;
    qualifier?: PeriodQualifier;
    className?: string;
}

const frequencyLabels: Record<TrackingFrequency, string> = {
    daily: 'Daily',
    weekly: 'Weekly',
    monthly: 'Monthly',
};

const qualifierLabels: Record<PeriodQualifier, string> = {
    ongoing: 'Ongoing',
    partial: 'Partial period',
    finished: 'Finished',
};

const qualifierVariant: Record<
    PeriodQualifier,
    'neutral' | 'warning' | 'info'
> = {
    ongoing: 'info',
    partial: 'warning',
    finished: 'neutral',
};

export function PeriodBadge({
    frequency,
    qualifier,
    className,
}: PeriodBadgeProps) {
    return (
        <span
            className={cn(
                'inline-flex flex-wrap items-center gap-2',
                className,
            )}
        >
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{frequencyLabels[frequency]}</span>
            </span>
            {qualifier ? (
                <>
                    <span
                        aria-hidden="true"
                        className="text-xs text-muted-foreground"
                    >
                        ·
                    </span>
                    <Badge variant={qualifierVariant[qualifier]}>
                        {qualifierLabels[qualifier]}
                    </Badge>
                </>
            ) : null}
        </span>
    );
}
