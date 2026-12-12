import { Archive, ArrowUpDown, Moon, Plus, Sun } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/common/PageHeader';
import { Button, buttonVariants } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { useTheme } from '@/hooks/useTheme';
import { formatTrackingDate, getTrackingGreeting } from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export interface DashboardHeaderProps {
    userName: string;
    trackingTimezone: string;
    canReorder?: boolean;
    onReorderClick?: () => void;
}

export function DashboardHeader({
    userName,
    trackingTimezone,
    canReorder = false,
    onReorderClick,
}: DashboardHeaderProps) {
    const { isDark, toggleTheme } = useTheme();
    const greeting = getTrackingGreeting(trackingTimezone);
    const trackingDate = formatTrackingDate(trackingTimezone);

    return (
        <PageHeader
            title={`${greeting}, ${userName}`}
            subtitle={`${trackingDate} · ${trackingTimezone} — Small actions. Lasting change.`}
            utility={
                <IconButton
                    aria-label={
                        isDark
                            ? 'Switch to light theme'
                            : 'Switch to dark theme'
                    }
                    variant="outline"
                    onClick={toggleTheme}
                    className="md:hidden"
                >
                    {isDark ? (
                        <Sun className="h-4 w-4" aria-hidden="true" />
                    ) : (
                        <Moon className="h-4 w-4" aria-hidden="true" />
                    )}
                </IconButton>
            }
            actions={
                <>
                    <Link
                        to="/habits/archived"
                        className={cn(
                            buttonVariants({ variant: 'outline', size: 'md' }),
                            'no-underline',
                        )}
                    >
                        <Archive
                            className="h-4 w-4 shrink-0"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                        <span>Archived</span>
                    </Link>
                    {canReorder && onReorderClick ? (
                        <Button
                            variant="outline"
                            size="md"
                            onClick={onReorderClick}
                        >
                            <ArrowUpDown
                                className="h-4 w-4 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                            <span>Reorder habits</span>
                        </Button>
                    ) : null}
                    <Link
                        to="/habits/new"
                        className={cn(
                            buttonVariants({ variant: 'primary', size: 'md' }),
                            'no-underline',
                        )}
                    >
                        <Plus
                            className="h-4 w-4 shrink-0"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                        <span>Create habit</span>
                    </Link>
                </>
            }
        />
    );
}
