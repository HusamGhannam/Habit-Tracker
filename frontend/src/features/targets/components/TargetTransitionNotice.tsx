import { InlineAlert } from '@/components/feedback/InlineAlert';
import type {
    Target,
    TrackingFrequency,
} from '@/features/habits/types/habit.types';
import { formatFrequencyLabel } from '@/lib/format/numbers';

export interface TargetTransitionNoticeProps {
    currentTarget: Target;
    pendingTarget: Target | null;
    nextPeriod: TrackingFrequency;
    nextAmount: string;
}

export function TargetTransitionNotice({
    currentTarget,
    pendingTarget,
    nextPeriod,
    nextAmount,
}: TargetTransitionNoticeProps) {
    const isFrequencyChanging = nextPeriod !== currentTarget.period;
    const isSameAsCurrent =
        nextPeriod === currentTarget.period &&
        nextAmount.trim() === currentTarget.amount.trim();

    return (
        <div className="space-y-2.5">
            {pendingTarget ? (
                <InlineAlert
                    tone="warning"
                    title="Replaces scheduled target change"
                    description="You already have a scheduled target change. Saving a new target will replace that scheduled change."
                />
            ) : null}

            {isFrequencyChanging ? (
                <InlineAlert
                    tone="warning"
                    title={`Changing frequency from ${formatFrequencyLabel(currentTarget.period).toLowerCase()} to ${formatFrequencyLabel(nextPeriod).toLowerCase()}`}
                    description="Your new target will begin after the current tracking period ends. Switching frequencies restarts your current streak when the new target activates, while previous personal bests remain saved."
                />
            ) : !isSameAsCurrent ? (
                <InlineAlert
                    tone="info"
                    title="Scheduled for the next tracking period"
                    description="Your new target will begin after the current tracking period ends. Changing only the target amount preserves your current streak."
                />
            ) : (
                <InlineAlert
                    tone="info"
                    title="Target rules"
                    description="Target adjustments apply starting after the current tracking period ends so past periods keep their original goal."
                />
            )}
        </div>
    );
}
