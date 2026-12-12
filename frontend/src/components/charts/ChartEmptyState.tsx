import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export interface ChartEmptyStateProps {
    title: string;
    description: string;
    icon?: ReactNode;
    action?: ReactNode;
    className?: string;
}

export function ChartEmptyState({
    title,
    description,
    icon,
    action,
    className,
}: ChartEmptyStateProps) {
    return (
        <div
            className={cn(
                'flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-muted/35 px-5 py-10 text-center',
                className,
            )}
        >
            {icon ? (
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-surface-muted text-muted-foreground">
                    {icon}
                </div>
            ) : null}
            <p className="text-sm font-semibold text-foreground">{title}</p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
                {description}
            </p>
            {action ? <div className="mt-4">{action}</div> : null}
        </div>
    );
}
