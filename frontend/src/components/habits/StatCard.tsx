import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils/cn';

export interface StatCardProps {
    title: string;
    value: string | number;
    caption?: string;
    icon?: ReactNode;
    className?: string;
}

export function StatCard({
    title,
    value,
    caption,
    icon,
    className,
}: StatCardProps) {
    return (
        <Card className={cn('p-5', className)}>
            <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium text-muted-foreground">
                    {title}
                </p>
                {icon ? (
                    <span
                        aria-hidden="true"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-primary"
                    >
                        {icon}
                    </span>
                ) : null}
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-3xl">
                {value}
            </p>
            {caption ? (
                <p className="mt-1 text-xs text-muted-foreground">{caption}</p>
            ) : null}
        </Card>
    );
}
