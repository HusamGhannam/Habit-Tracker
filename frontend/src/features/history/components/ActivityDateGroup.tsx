import type {
    EntryHistoryItem,
    Habit,
} from '@/features/habits/types/habit.types';
import { ActivityListItem } from '@/features/history/components/ActivityListItem';
import type { TimelineDateGroup } from '@/features/history/types/history.types';

export interface ActivityDateGroupProps {
    group: TimelineDateGroup;
    habitsById: ReadonlyMap<number, Habit>;
    timezone: string;
    onSelectEntry: (entry: EntryHistoryItem) => void;
}

export function ActivityDateGroup({
    group,
    habitsById,
    timezone,
    onSelectEntry,
}: ActivityDateGroupProps) {
    const countLabel =
        group.entries.length === 1
            ? '1 entry'
            : `${group.entries.length} entries`;

    return (
        <section aria-label={group.heading} className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                    <h3 className="text-sm font-semibold text-foreground">
                        {group.heading}
                    </h3>
                    {group.subheading ? (
                        <span className="text-xs text-muted-foreground">
                            {group.subheading}
                        </span>
                    ) : null}
                </div>
                <span className="text-xs tabular-nums text-muted-foreground">
                    {countLabel}
                </span>
            </div>

            <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
                {group.entries.map((entry) => (
                    <ActivityListItem
                        key={entry.id}
                        entry={entry}
                        habit={habitsById.get(entry.habit_id)}
                        timezone={timezone}
                        onSelect={onSelectEntry}
                    />
                ))}
            </ul>
        </section>
    );
}
