import { useState } from 'react';
import { cn } from '@/lib/utils/cn';

const sizeClasses = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-12 w-12 text-base',
} as const;

export interface AvatarProps {
    name: string;
    src?: string | null;
    size?: keyof typeof sizeClasses;
    className?: string;
}

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
    return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

export function Avatar({ name, src, size = 'md', className }: AvatarProps) {
    const [imageError, setImageError] = useState(false);
    const showImage = Boolean(src) && !imageError;

    return (
        <span
            role="img"
            aria-label={name}
            className={cn(
                'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-selected font-semibold text-selected-foreground select-none',
                sizeClasses[size],
                className,
            )}
        >
            {showImage && src ? (
                <img
                    src={src}
                    alt={name}
                    onError={() => setImageError(true)}
                    className="h-full w-full object-cover"
                />
            ) : (
                <span aria-hidden="true">{getInitials(name)}</span>
            )}
        </span>
    );
}
