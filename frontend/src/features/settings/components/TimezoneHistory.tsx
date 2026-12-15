import { Clock } from 'lucide-react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/Card';
import type { TimezoneEntry } from '@/features/account/types/account.types';
import { formatDateTime } from '@/lib/format/dates';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { formatTimezoneDisplayName } from '@/lib/timezones/timezones';

export interface TimezoneHistoryProps {
    entries: readonly TimezoneEntry[];
    referenceIso: string;
}

function resolveStatusLabel(
    entry: TimezoneEntry,
    refMs: number,
): 'Past' | 'Active' | 'Scheduled' {
    const fromMs = Date.parse(entry.effective_from);
    const untilMs = entry.effective_until
        ? Date.parse(entry.effective_until)
        : null;

    if (!Number.isNaN(fromMs) && fromMs > refMs) {
        return 'Scheduled';
    }
    if (untilMs !== null && !Number.isNaN(untilMs) && untilMs <= refMs) {
        return 'Past';
    }
    return 'Active';
}

export function TimezoneHistory({
    entries,
    referenceIso,
}: TimezoneHistoryProps) {
    const parsedRef = Date.parse(referenceIso);
    const refMs = Number.isNaN(parsedRef) ? Date.now() : parsedRef;

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">Timezone history</CardTitle>
                <CardDescription>
                    Historical periods always keep the timezone that was active
                    when they occurred so streaks and day boundaries remain
                    immutable.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {entries.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        No timezone history records are available yet.
                    </p>
                ) : (
                    <ol className="divide-y divide-border">
                        {entries.map((entry) => {
                            const status = resolveStatusLabel(entry, refMs);
                            const fromLabel = formatDateTime(
                                entry.effective_from,
                                entry.timezone,
                            );
                            const untilLabel = entry.effective_until
                                ? formatDateTime(
                                      entry.effective_until,
                                      entry.timezone,
                                  )
                                : 'Ongoing';

                            return (
                                <li
                                    key={`${entry.timezone}-${entry.effective_from}`}
                                    className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-muted-foreground">
                                            <Clock
                                                className="h-4 w-4"
                                                strokeWidth={ICON_STROKE}
                                                aria-hidden="true"
                                            />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-foreground">
                                                {formatTimezoneDisplayName(
                                                    entry.timezone,
                                                )}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {fromLabel} → {untilLabel}
                                            </p>
                                        </div>
                                    </div>

                                    <span
                                        className={
                                            status === 'Active'
                                                ? 'text-xs font-semibold text-success'
                                                : status === 'Scheduled'
                                                  ? 'text-xs font-semibold text-primary'
                                                  : 'text-xs font-medium text-muted-foreground'
                                        }
                                    >
                                        {status}
                                    </span>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </CardContent>
        </Card>
    );
}
