import { Card } from '@/components/ui/Card';
import type {
    StreakRecord,
    Streaks,
} from '@/features/habits/types/habit.types';

export interface HistoricalStreakRecordsProps {
    longest: Streaks['longest'];
}

interface FrequencyRecordConfig {
    key: 'daily' | 'weekly' | 'monthly';
    label: string;
    singular: string;
    plural: string;
    record: StreakRecord | null;
}

function formatUnitCount(
    count: number,
    singular: string,
    plural: string,
): string {
    return `${count} ${count === 1 ? singular : plural}`;
}

export function HistoricalStreakRecords({
    longest,
}: HistoricalStreakRecordsProps) {
    const entries: FrequencyRecordConfig[] = [
        {
            key: 'daily',
            label: 'Daily',
            singular: 'day',
            plural: 'days',
            record: longest.daily,
        },
        {
            key: 'weekly',
            label: 'Weekly',
            singular: 'week',
            plural: 'weeks',
            record: longest.weekly,
        },
        {
            key: 'monthly',
            label: 'Monthly',
            singular: 'month',
            plural: 'months',
            record: longest.monthly,
        },
    ];

    return (
        <Card className="space-y-4 p-5">
            <div className="space-y-1">
                <h2 className="text-base font-semibold text-foreground">
                    Longest streaks by frequency
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                    Personal bests stay separated by tracking frequency so days,
                    weeks, and months are never mixed.
                </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
                {entries.map((item) => (
                    <div
                        key={item.key}
                        className="space-y-2 rounded-xl border border-border bg-surface-muted/35 p-3.5"
                    >
                        <p className="text-xs font-semibold text-foreground">
                            {item.label}
                        </p>

                        {item.record ? (
                            <dl className="space-y-1.5 text-xs">
                                <div className="flex items-baseline justify-between gap-2">
                                    <dt className="text-muted-foreground">
                                        Participation
                                    </dt>
                                    <dd className="font-semibold tabular-nums text-foreground">
                                        {formatUnitCount(
                                            item.record.streak,
                                            item.singular,
                                            item.plural,
                                        )}
                                    </dd>
                                </div>
                                <div className="flex items-baseline justify-between gap-2">
                                    <dt className="text-muted-foreground">
                                        Perfect
                                    </dt>
                                    <dd className="font-semibold tabular-nums text-foreground">
                                        {formatUnitCount(
                                            item.record.perfect_streak,
                                            item.singular,
                                            item.plural,
                                        )}
                                    </dd>
                                </div>
                            </dl>
                        ) : (
                            <p className="text-xs text-muted-foreground">
                                Not tracked yet
                            </p>
                        )}
                    </div>
                ))}
            </div>
        </Card>
    );
}
