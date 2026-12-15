import type {
    EntryHistoryItem,
    Habit,
} from '@/features/habits/types/habit.types';
import { ActivityDateGroup } from '@/features/history/components/ActivityDateGroup';
import type { TimelineDateGroup } from '@/features/history/types/history.types';

export interface ActivityTimelineProps {
    groups: readonly TimelineDateGroup[];
    habitsById: ReadonlyMap<number, Habit>;
    timezone: string;
    onSelectEntry: (entry: EntryHistoryItem) => void;
}

export function ActivityTimeline({
    groups,
    habitsById,
    timezone,
    onSelectEntry,
}: ActivityTimelineProps) {
    return (
        <div className="space-y-6">
            {groups.map((group) => (
                <ActivityDateGroup
                    key={group.dateKey}
                    group={group}
                    habitsById={habitsById}
                    timezone={timezone}
                    onSelectEntry={onSelectEntry}
                />
            ))}
        </div>
    );
}
