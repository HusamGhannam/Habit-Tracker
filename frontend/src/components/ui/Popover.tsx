import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export interface PopoverProps {
    triggerLabel: string;
    triggerIcon?: ReactNode;
    children: ReactNode;
    align?: 'left' | 'right';
    className?: string;
}

export function Popover({
    triggerLabel,
    triggerIcon,
    children,
    align = 'left',
    className,
}: PopoverProps) {
    const [open, setOpen] = useState(false);
    const panelId = useId();
    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;

        const handlePointerDown = (event: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
                triggerRef.current?.focus();
            }
        };

        window.addEventListener('mousedown', handlePointerDown);
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('mousedown', handlePointerDown);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

    return (
        <div
            ref={containerRef}
            className={cn('relative inline-block', className)}
        >
            <button
                ref={triggerRef}
                type="button"
                aria-expanded={open}
                aria-controls={open ? panelId : undefined}
                onClick={() => setOpen((prev) => !prev)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3.5 text-sm font-medium whitespace-nowrap text-foreground transition-colors hover:bg-surface-hover active:bg-surface-active"
            >
                {triggerIcon ? (
                    <span aria-hidden="true" className="inline-flex shrink-0">
                        {triggerIcon}
                    </span>
                ) : null}
                <span>{triggerLabel}</span>
            </button>

            {open ? (
                <div
                    id={panelId}
                    role="dialog"
                    className={cn(
                        'absolute z-40 mt-2 w-72 rounded-2xl border border-border bg-surface p-4 text-sm text-foreground shadow-[var(--shadow-md)]',
                        align === 'right' ? 'right-0' : 'left-0',
                    )}
                >
                    {children}
                </div>
            ) : null}
        </div>
    );
}
