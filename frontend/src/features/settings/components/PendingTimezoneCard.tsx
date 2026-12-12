import { CalendarClock } from 'lucide-react';
import type { TimezoneEntry } from '@/features/account/types/account.types';
import { formatDateTime } from '@/lib/format/dates';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import {
    formatTimezoneDisplayName,
    formatTimezoneOffsetLabel,
} from '@/lib/timezones/timezones';

export interface PendingTimezoneCardProps {
    currentTimezone: string;
    pending: TimezoneEntry;
}

export function PendingTimezoneCard({
    currentTimezone,
    pending,
}: PendingTimezoneCardProps) {
    const nextOffset = formatTimezoneOffsetLabel(pending.timezone);
    const effectiveLabel = formatDateTime(
        pending.effective_from,
        currentTimezone,
    );

    return (
        <section
            aria-label="Scheduled timezone change"
            className="rounded-2xl border border-primary/30 bg-selected/60 p-4 text-sm text-foreground"
        >
            <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-primary shadow-[var(--shadow-sm)]">
                    <CalendarClock
                        className="h-4.5 w-4.5"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-semibold text-foreground">
                        Scheduled change:{' '}
                        {formatTimezoneDisplayName(pending.timezone)}
                        {nextOffset ? ` (${nextOffset})` : ''}
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                        Activates at your next local day boundary (
                        {effectiveLabel} in {currentTimezone}). Today’s tracking
                        periods stay on {currentTimezone}, and you can replace
                        this pending schedule by choosing a different timezone
                        below.
                    </p>
                </div>
            </div>
        </section>
    );
}
