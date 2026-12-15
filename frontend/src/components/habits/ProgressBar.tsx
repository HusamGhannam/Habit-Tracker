import { formatPercentage } from '@/lib/format/numbers';
import { cn } from '@/lib/utils/cn';

export interface ProgressBarProps {
    percentage: number;
    label: string;
    trackColor?: string;
    fillColor?: string;
    showLabel?: boolean;
    className?: string;
}

export function ProgressBar({
    percentage,
    label,
    trackColor,
    fillColor,
    showLabel = false,
    className,
}: ProgressBarProps) {
    const capped = Math.max(
        0,
        Math.min(100, Number.isFinite(percentage) ? percentage : 0),
    );
    const displayPercent = formatPercentage(percentage);

    return (
        <div className={cn('space-y-1.5', className)}>
            {showLabel ? (
                <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-muted-foreground">
                        {label}
                    </span>
                    <span className="font-semibold tabular-nums text-foreground">
                        {displayPercent}
                    </span>
                </div>
            ) : null}
            <div
                role="progressbar"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(capped)}
                aria-valuetext={`${displayPercent} complete`}
                className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
                style={trackColor ? { backgroundColor: trackColor } : undefined}
            >
                <div
                    className="h-full rounded-full bg-primary transition-[width] duration-200 ease-out"
                    style={{
                        width: `${capped}%`,
                        ...(fillColor
                            ? { backgroundColor: fillColor }
                            : undefined),
                    }}
                />
            </div>
        </div>
    );
}
