import { ChevronRight, Globe2 } from 'lucide-react';
import { Link } from 'react-router';
import { Avatar } from '@/components/ui/Avatar';
import { Card, CardContent } from '@/components/ui/Card';
import type { UserProfile } from '@/features/account/types/account.types';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import {
    formatTimezoneDisplayName,
    formatTimezoneOffsetLabel,
} from '@/lib/timezones/timezones';

export interface ProfileSummaryProps {
    user: UserProfile;
    hasPendingTimezone?: boolean;
}

export function ProfileSummary({
    user,
    hasPendingTimezone = false,
}: ProfileSummaryProps) {
    const offset = formatTimezoneOffsetLabel(user.timezone);

    return (
        <Card>
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                    <Avatar name={user.name} size="lg" />
                    <div className="min-w-0 space-y-1">
                        <h2 className="truncate text-lg font-semibold text-foreground">
                            {user.name}
                        </h2>
                        <p className="truncate text-sm text-muted-foreground">
                            {user.email}
                        </p>
                        <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                            <Globe2
                                className="h-3.5 w-3.5 shrink-0 text-primary"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                            <span>
                                {formatTimezoneDisplayName(user.timezone)}
                                {offset ? ` (${offset})` : ''}
                            </span>
                            {hasPendingTimezone ? (
                                <span className="font-medium text-primary">
                                    · Change scheduled
                                </span>
                            ) : null}
                        </p>
                    </div>
                </div>

                <Link
                    to="/settings/profile"
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-muted px-4 text-sm font-medium text-foreground no-underline transition-colors hover:bg-surface-hover"
                >
                    <span>Edit profile</span>
                    <ChevronRight
                        className="h-4 w-4 text-muted-foreground"
                        aria-hidden="true"
                    />
                </Link>
            </CardContent>
        </Card>
    );
}
