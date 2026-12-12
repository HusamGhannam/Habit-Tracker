import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-7 w-7',
} as const;

export interface LoadingSpinnerProps {
    size?: keyof typeof sizeClasses;
    label?: string;
    className?: string;
}

export function LoadingSpinner({
    size = 'md',
    label = 'Loading',
    className,
}: LoadingSpinnerProps) {
    return (
        <span
            role="status"
            aria-label={label}
            className={cn('inline-flex items-center justify-center', className)}
        >
            <Loader2
                className={cn('animate-spin text-current', sizeClasses[size])}
                aria-hidden="true"
            />
            <span className="sr-only">{label}</span>
        </span>
    );
}
