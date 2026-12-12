import { useState } from 'react';
import { PageContainer } from '@/components/common/PageContainer';
import { PageHeader } from '@/components/common/PageHeader';
import { Card } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { HabitForm } from '@/features/habits/components/HabitForm';
import { useHabitForm } from '@/features/habits/hooks/useHabitForm';
import type { HabitSubmitDevOutcome } from '@/features/habits/types/habit.types';

const DEV_SUBMIT_OUTCOMES: readonly {
    value: HabitSubmitDevOutcome;
    label: string;
}[] = [
    { value: 'success', label: 'Success' },
    { value: 'validation_error', label: 'Validation error' },
    { value: 'network_error', label: 'Network error' },
] as const;

export function CreateHabitPage() {
    const [submitOutcome, setSubmitOutcome] =
        useState<HabitSubmitDevOutcome>('success');

    const controller = useHabitForm({
        mode: 'create',
        submitOutcome,
    });

    return (
        <PageContainer size="default" className="space-y-6">
            <PageHeader
                title="Start something good."
                subtitle="Small actions today shape who you become tomorrow."
            />

            <HabitForm mode="create" controller={controller} />

            {import.meta.env.DEV ? (
                <Card
                    aria-label="Development submission preview"
                    className="space-y-3 border-dashed p-4 sm:p-5"
                >
                    <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-foreground">
                            Development submission simulation
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Dev-only toggle to preview server validation or
                            network error handling without backend calls.
                        </p>
                    </div>
                    <SegmentedControl<HabitSubmitDevOutcome>
                        ariaLabel="Create submission simulation"
                        value={submitOutcome}
                        onValueChange={setSubmitOutcome}
                        options={DEV_SUBMIT_OUTCOMES}
                    />
                </Card>
            ) : null}
        </PageContainer>
    );
}
