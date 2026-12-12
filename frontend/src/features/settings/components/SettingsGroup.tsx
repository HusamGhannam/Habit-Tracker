import type { PropsWithChildren } from 'react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils/cn';

export type SettingsGroupProps = PropsWithChildren<{
    title: string;
    description?: string;
    className?: string;
}>;

export function SettingsGroup({
    title,
    description,
    children,
    className,
}: SettingsGroupProps) {
    return (
        <section aria-label={title} className={cn('space-y-2', className)}>
            <div className="px-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {title}
                </h2>
                {description ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                        {description}
                    </p>
                ) : null}
            </div>
            <Card className="divide-y divide-border overflow-hidden">
                {children}
            </Card>
        </section>
    );
}
