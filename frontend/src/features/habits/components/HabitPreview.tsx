import { useId } from 'react';
import { Card } from '@/components/ui/Card';
import { isValidHexColor } from '@/components/habits/HabitColorPicker';
import { HabitCard } from '@/features/habits/components/HabitCard';
import { DEFAULT_HABIT_COLOR } from '@/features/habits/schemas/habitForm.schema';
import type {
    HabitSummary,
    TrackingFrequency,
} from '@/features/habits/types/habit.types';

export interface HabitPreviewProps {
    mode: 'create' | 'edit';
    name: string;
    unit: string;
    targetAmount: string;
    targetPeriod: TrackingFrequency;
    color: string;
    icon: string;
    existingSummary?: HabitSummary;
}

function periodToStreakUnit(
    period: TrackingFrequency,
): 'days' | 'weeks' | 'months' {
    switch (period) {
        case 'daily':
            return 'days';
        case 'weekly':
            return 'weeks';
        case 'monthly':
            return 'months';
    }
}

export function HabitPreview({
    mode,
    name,
    unit,
    targetAmount,
    targetPeriod,
    color,
    icon,
    existingSummary,
}: HabitPreviewProps) {
    const headingId = useId();
    const safeColor = isValidHexColor(color) ? color : DEFAULT_HABIT_COLOR;
    const displayName = name.trim() || 'New habit';
    const displayUnit = unit.trim() || 'units';
    const displayTarget = targetAmount.trim() || '—';

    const previewHabit: HabitSummary =
        mode === 'edit' && existingSummary
            ? {
                  ...existingSummary,
                  name: displayName,
                  icon,
                  color: safeColor,
                  unit: displayUnit,
              }
            : {
                  id: 0,
                  name: displayName,
                  icon,
                  color: safeColor,
                  unit: displayUnit,
                  unit_locked: false,
                  version: 1,
                  target: {
                      id: 0,
                      amount: displayTarget,
                      period: targetPeriod,
                      effective_from: '2026-12-08T00:00:00Z',
                      effective_until: null,
                  },
                  period: {
                      type: targetPeriod,
                      starts_at: '2026-12-08T00:00:00Z',
                      ends_at: '2026-12-09T00:00:00Z',
                      eligible: true,
                      state: 'ongoing',
                  },
                  progress: {
                      amount: '0',
                      target: displayTarget,
                      remaining: displayTarget,
                      percentage: 0,
                      status: 'not_started',
                  },
                  streaks: {
                      streak: 0,
                      perfect_streak: 0,
                      unit: periodToStreakUnit(targetPeriod),
                      state: 'pending',
                      perfect_state: 'pending',
                      provisional: false,
                  },
              };

    return (
        <section aria-labelledby={headingId} className="space-y-3">
            <div className="space-y-1">
                <h2
                    id={headingId}
                    className="text-lg font-semibold tracking-tight text-foreground"
                >
                    Live preview
                </h2>
                <p className="text-xs text-muted-foreground">
                    {mode === 'create'
                        ? 'Preview of how this habit appears on your dashboard starting at 0%.'
                        : 'Preview reflects your updated appearance while preserving current progress.'}
                </p>
            </div>

            <Card className="p-4 sm:p-5">
                <HabitCard habit={previewHabit} interactive={false} />
            </Card>
        </section>
    );
}
