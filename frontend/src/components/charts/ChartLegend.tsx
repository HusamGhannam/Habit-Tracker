import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils/cn';

export interface ChartLegendItem {
    key: string;
    label: string;
    description?: string;
    swatchClassName?: string;
    swatchStyle?: CSSProperties;
    variant?: 'square' | 'line' | 'dashed-line';
}

export interface ChartLegendProps {
    items: readonly ChartLegendItem[];
    title?: string;
    ariaLabel?: string;
    className?: string;
}

export function ChartLegend({
    items,
    title,
    ariaLabel = 'Chart legend',
    className,
}: ChartLegendProps) {
    if (items.length === 0) return null;

    return (
        <div
            className={cn(
                'flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-muted-foreground',
                className,
            )}
            role="list"
            aria-label={ariaLabel}
        >
            {title ? (
                <span className="font-medium text-muted-foreground">
                    {title}
                </span>
            ) : null}

            {items.map((item) => (
                <span
                    key={item.key}
                    role="listitem"
                    title={item.description}
                    className="inline-flex items-center gap-1.5"
                >
                    {item.variant === 'line' ||
                    item.variant === 'dashed-line' ? (
                        <span
                            className={cn(
                                'inline-block w-4 shrink-0 border-t-2',
                                item.variant === 'dashed-line'
                                    ? 'border-dashed'
                                    : 'border-solid',
                                item.swatchClassName,
                            )}
                            style={item.swatchStyle}
                            aria-hidden="true"
                        />
                    ) : (
                        <span
                            className={cn(
                                'inline-block h-3.5 w-3.5 shrink-0 rounded-sm border',
                                item.swatchClassName,
                            )}
                            style={item.swatchStyle}
                            aria-hidden="true"
                        />
                    )}
                    <span className="tabular-nums text-foreground">
                        {item.label}
                    </span>
                </span>
            ))}
        </div>
    );
}
