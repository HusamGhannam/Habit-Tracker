import { useEffect, useId, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export interface TooltipProps {
    content: string;
    children: ReactNode;
    side?: 'top' | 'bottom';
    className?: string;
}

export function Tooltip({
    content,
    children,
    side = 'top',
    className,
}: TooltipProps) {
    const [open, setOpen] = useState(false);
    const tooltipId = useId();

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open]);

    return (
        <span
            className={cn('relative inline-flex items-center', className)}
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => setOpen(false)}
            onFocusCapture={() => setOpen(true)}
            onBlurCapture={() => setOpen(false)}
        >
            <span aria-describedby={open ? tooltipId : undefined}>
                {children}
            </span>
            {open ? (
                <span
                    id={tooltipId}
                    role="tooltip"
                    className={cn(
                        'pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground shadow-[var(--shadow-md)]',
                        side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
                    )}
                >
                    {content}
                </span>
            ) : null}
        </span>
    );
}
