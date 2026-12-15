import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils/cn';

export interface ChartContainerProps {
    title: string;
    subtitle?: string;
    controls?: ReactNode;
    contextStrip?: ReactNode;
    footer?: ReactNode;
    isLoading?: boolean;
    isFetching?: boolean;
    isError?: boolean;
    isEmpty?: boolean;
    loadingFallback?: ReactNode;
    errorFallback?: ReactNode;
    emptyFallback?: ReactNode;
    children: ReactNode;
    className?: string;
}

export function ChartContainer({
    title,
    subtitle,
    controls,
    contextStrip,
    footer,
    isLoading = false,
    isFetching = false,
    isError = false,
    isEmpty = false,
    loadingFallback,
    errorFallback,
    emptyFallback,
    children,
    className,
}: ChartContainerProps) {
    return (
        <Card className={cn('space-y-4 p-5', className)}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                        <h2 className="text-lg font-semibold text-foreground">
                            {title}
                        </h2>
                        {isFetching && !isLoading ? (
                            <span className="text-xs font-medium text-muted-foreground">
                                Updating…
                            </span>
                        ) : null}
                    </div>
                    {subtitle ? (
                        <p className="text-xs text-muted-foreground">
                            {subtitle}
                        </p>
                    ) : null}
                </div>

                {controls ? (
                    <div className="flex flex-wrap items-center gap-2">
                        {controls}
                    </div>
                ) : null}
            </div>

            {contextStrip ? (
                <div className="border-t border-border/70 pt-3">
                    {contextStrip}
                </div>
            ) : null}

            {isLoading && loadingFallback ? (
                loadingFallback
            ) : isError && errorFallback ? (
                errorFallback
            ) : isEmpty && emptyFallback ? (
                emptyFallback
            ) : (
                <div className="space-y-4">
                    <div className="min-w-0">{children}</div>
                    {footer}
                </div>
            )}
        </Card>
    );
}
