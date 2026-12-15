import { X } from 'lucide-react';
import {
    useEffect,
    useId,
    useRef,
    type PropsWithChildren,
    type ReactNode,
} from 'react';
import { cn } from '@/lib/utils/cn';

export type DialogProps = PropsWithChildren<{
    open: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    footer?: ReactNode;
    className?: string;
}>;

export function Dialog({
    open,
    onClose,
    title,
    description,
    footer,
    children,
    className,
}: DialogProps) {
    const titleId = useId();
    const descriptionId = useId();
    const panelRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;

        const previousFocus =
            document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const frame = requestAnimationFrame(() => {
            const firstFocusable = panelRef.current?.querySelector<HTMLElement>(
                'input:not([disabled]), button:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
            );
            (firstFocusable ?? panelRef.current)?.focus();
        });

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            cancelAnimationFrame(frame);
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
            previousFocus?.focus();
        };
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
            role="presentation"
        >
            <div
                aria-hidden="true"
                onClick={onClose}
                className="fixed inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity duration-150"
            />
            <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={description ? descriptionId : undefined}
                tabIndex={-1}
                className={cn(
                    'relative z-10 flex max-h-[88dvh] w-full max-w-md flex-col rounded-2xl border border-border bg-surface text-foreground shadow-[var(--shadow-overlay)] focus:outline-none',
                    className,
                )}
            >
                <DialogHeader>
                    <div className="min-w-0 space-y-1">
                        <DialogTitle id={titleId}>{title}</DialogTitle>
                        {description ? (
                            <DialogDescription id={descriptionId}>
                                {description}
                            </DialogDescription>
                        ) : null}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close dialog"
                        className="-mt-1 -mr-2 inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
                    >
                        <X className="h-5 w-5" aria-hidden="true" />
                    </button>
                </DialogHeader>

                <div className="overflow-y-auto px-5 py-4 sm:px-6">
                    {children}
                </div>

                {footer ? <DialogFooter>{footer}</DialogFooter> : null}
            </div>
        </div>
    );
}

export function DialogHeader({
    className,
    children,
}: PropsWithChildren<{ className?: string }>) {
    return (
        <div
            className={cn(
                'flex items-start justify-between gap-4 border-b border-border px-5 pt-5 pb-3.5 sm:px-6',
                className,
            )}
        >
            {children}
        </div>
    );
}

export function DialogTitle({
    id,
    className,
    children,
}: PropsWithChildren<{ id?: string; className?: string }>) {
    return (
        <h2
            id={id}
            className={cn(
                'text-lg font-semibold leading-snug tracking-tight text-foreground',
                className,
            )}
        >
            {children}
        </h2>
    );
}

export function DialogDescription({
    id,
    className,
    children,
}: PropsWithChildren<{ id?: string; className?: string }>) {
    return (
        <p
            id={id}
            className={cn(
                'text-sm leading-relaxed text-muted-foreground',
                className,
            )}
        >
            {children}
        </p>
    );
}

export function DialogFooter({
    className,
    children,
}: PropsWithChildren<{ className?: string }>) {
    return (
        <div
            className={cn(
                'flex flex-col-reverse gap-2 border-t border-border px-5 py-4 sm:flex-row sm:justify-end sm:px-6',
                className,
            )}
        >
            {children}
        </div>
    );
}
