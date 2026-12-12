import { Info } from 'lucide-react';
import { formatIneligibilityReason } from '@/lib/format/dates';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface PeriodEligibilityNoticeProps {
    reasons: readonly string[];
}

export function PeriodEligibilityNotice({
    reasons,
}: PeriodEligibilityNoticeProps) {
    const messages =
        reasons.length > 0
            ? reasons.map((reason) => formatIneligibilityReason(reason))
            : [formatIneligibilityReason('default')];

    return (
        <div
            role="note"
            className="flex items-start gap-2 rounded-xl border border-border bg-surface-muted/45 px-3 py-2.5 text-xs text-muted-foreground"
        >
            <Info
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground"
                strokeWidth={ICON_STROKE}
                aria-hidden="true"
            />
            <div className="space-y-1">
                <p className="font-medium text-foreground">
                    Excluded from consistency streaks
                </p>
                <ul className="space-y-0.5 leading-relaxed">
                    {messages.map((message, index) => (
                        <li key={`${index}-${message}`}>{message}</li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
