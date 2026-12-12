import { Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export interface DisabledStateProps {
    title: string;
    description: string;
    icon?: ReactNode;
    className?: string;
}

export function DisabledState({
    title,
    description,
    icon,
    className,
}: DisabledStateProps) {
    return (
        <div
            aria-disabled="true"
            className={cn(
                'flex items-start gap-3 rounded-xl border border-disabled-border bg-disabled p-4 text-disabled-foreground',
                className,
            )}
        >
            <span
                aria-hidden="true"
                className="mt-0.5 inline-flex shrink-0 text-muted-foreground"
            >
                {icon ?? <Lock className="h-4 w-4" />}
            </span>
            <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-medium text-foreground">{title}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                    {description}
                </p>
            </div>
        </div>
    );
}
