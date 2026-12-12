import { formatPercentage } from '@/lib/format/numbers';
import { cn } from '@/lib/utils/cn';

export interface CircularProgressProps {
    percentage: number | null;
    size?: number;
    strokeWidth?: number;
    label: string;
    trackColor?: string;
    fillColor?: string;
    className?: string;
}

export function CircularProgress({
    percentage,
    size = 84,
    strokeWidth = 7,
    label,
    trackColor,
    fillColor,
    className,
}: CircularProgressProps) {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const capped =
        percentage === null
            ? 0
            : Math.max(
                  0,
                  Math.min(100, Number.isFinite(percentage) ? percentage : 0),
              );
    const dashOffset = circumference - (capped / 100) * circumference;
    const textValue = percentage === null ? '—' : formatPercentage(percentage);

    return (
        <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percentage === null ? undefined : Math.round(capped)}
            aria-valuetext={
                percentage === null ? 'No active habits' : textValue
            }
            className={cn(
                'relative inline-flex shrink-0 items-center justify-center',
                className,
            )}
            style={{ width: size, height: size }}
        >
            <svg
                width={size}
                height={size}
                viewBox={`0 0 ${size} ${size}`}
                className="-rotate-90"
                aria-hidden="true"
            >
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={trackColor ?? 'currentColor'}
                    strokeWidth={strokeWidth}
                    className={trackColor ? undefined : 'text-surface-muted'}
                />
                {percentage !== null ? (
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        stroke={fillColor ?? 'currentColor'}
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                        className={cn(
                            'transition-[stroke-dashoffset] duration-300 ease-out',
                            fillColor ? undefined : 'text-primary',
                        )}
                    />
                ) : null}
            </svg>
            <span
                aria-hidden="true"
                className="absolute text-base font-semibold tracking-tight tabular-nums text-foreground"
            >
                {textValue}
            </span>
        </div>
    );
}
