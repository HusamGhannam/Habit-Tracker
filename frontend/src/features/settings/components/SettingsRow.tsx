import { ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export interface SettingsRowProps {
    icon: LucideIcon;
    title: string;
    description?: string;
    valueText?: string;
    to?: string;
    onClick?: () => void;
    tone?: 'default' | 'danger';
    trailing?: ReactNode;
    disabled?: boolean;
}

export function SettingsRow({
    icon: Icon,
    title,
    description,
    valueText,
    to,
    onClick,
    tone = 'default',
    trailing,
    disabled = false,
}: SettingsRowProps) {
    const content = (
        <>
            <span className="flex min-w-0 flex-1 items-center gap-3.5">
                <span
                    className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                        tone === 'danger'
                            ? 'bg-destructive-bg text-destructive'
                            : 'bg-surface-muted text-primary',
                    )}
                >
                    <Icon
                        className="h-5 w-5"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                </span>
                <span className="min-w-0 flex-1">
                    <span
                        className={cn(
                            'block text-sm font-semibold',
                            tone === 'danger'
                                ? 'text-destructive'
                                : 'text-foreground',
                        )}
                    >
                        {title}
                    </span>
                    {description ? (
                        <span className="block truncate text-xs text-muted-foreground">
                            {description}
                        </span>
                    ) : null}
                </span>
            </span>

            <span className="flex shrink-0 items-center gap-2">
                {valueText ? (
                    <span className="max-w-36 truncate text-xs font-medium text-muted-foreground">
                        {valueText}
                    </span>
                ) : null}
                {trailing}
                {to ? (
                    <ChevronRight
                        className="h-4 w-4 text-muted-foreground"
                        aria-hidden="true"
                    />
                ) : null}
            </span>
        </>
    );

    const rowClasses = cn(
        'flex min-h-16 w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors sm:px-5',
        (to || onClick) && !disabled
            ? 'cursor-pointer hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring'
            : '',
        disabled ? 'cursor-not-allowed opacity-60' : '',
    );

    if (to) {
        return (
            <Link to={to} className={cn(rowClasses, 'no-underline')}>
                {content}
            </Link>
        );
    }

    if (onClick) {
        return (
            <button
                type="button"
                disabled={disabled}
                onClick={onClick}
                className={rowClasses}
            >
                {content}
            </button>
        );
    }

    return <div className={rowClasses}>{content}</div>;
}
