import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { cn } from '@/lib/utils/cn';

export interface PageHeaderProps {
    title: string;
    subtitle?: string;
    backTo?: string;
    backLabel?: string;
    actions?: ReactNode;
    filters?: ReactNode;
    utility?: ReactNode;
    className?: string;
}

export function PageHeader({
    title,
    subtitle,
    backTo,
    backLabel = 'Back',
    actions,
    filters,
    utility,
    className,
}: PageHeaderProps) {
    return (
        <header className={cn('space-y-4', className)}>
            {backTo || utility ? (
                <div className="flex min-h-11 items-center justify-between gap-3">
                    {backTo ? (
                        <Link
                            to={backTo}
                            className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground no-underline transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                            <ArrowLeft
                                className="h-4 w-4 shrink-0"
                                strokeWidth={ICON_STROKE}
                                aria-hidden="true"
                            />
                            <span>{backLabel}</span>
                        </Link>
                    ) : (
                        <span aria-hidden="true" />
                    )}
                    {utility ? (
                        <div className="flex shrink-0 items-center gap-2">
                            {utility}
                        </div>
                    ) : null}
                </div>
            ) : null}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0 space-y-1">
                    <h1
                        tabIndex={-1}
                        data-page-heading="true"
                        className="text-2xl font-semibold leading-tight tracking-tight text-balance text-foreground focus:outline-none sm:text-[1.75rem]"
                    >
                        {title}
                    </h1>
                    {subtitle ? (
                        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                            {subtitle}
                        </p>
                    ) : null}
                </div>

                {actions ? (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {actions}
                    </div>
                ) : null}
            </div>

            {filters ? (
                <div className="flex flex-wrap items-center gap-2">
                    {filters}
                </div>
            ) : null}
        </header>
    );
}
