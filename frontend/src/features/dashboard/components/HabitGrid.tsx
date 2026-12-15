import type { HabitSummary } from '@/features/dashboard/types/dashboard.types';
import { HabitCard } from '@/features/habits/components/HabitCard';

export interface HabitGridProps {
    habits: readonly HabitSummary[];
    onQuickLog: (habit: HabitSummary) => void;
}

export function HabitGrid({ habits, onQuickLog }: HabitGridProps) {
    return (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {habits.map((habit) => (
                <HabitCard
                    key={habit.id}
                    habit={habit}
                    onQuickLog={onQuickLog}
                />
            ))}
        </div>
    );
}
