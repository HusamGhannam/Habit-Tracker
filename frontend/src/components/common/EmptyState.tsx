import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';

interface EmptyStateProps {
    icon?: ReactNode;
    title: string;
    description: string;
    action?: ReactNode;
}

export function EmptyState({
    icon,
    title,
    description,
    action,
}: EmptyStateProps) {
    return (
        <Card className="flex flex-col items-center justify-center px-6 py-12 text-center sm:py-16">
            {icon ? (
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-muted text-primary">
                    {icon}
                </div>
            ) : null}
            <h2 className="text-lg font-semibold tracking-tight text-balance">
                {title}
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                {description}
            </p>
            {action ? <div className="mt-5">{action}</div> : null}
        </Card>
    );
}
