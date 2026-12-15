import { X } from 'lucide-react';
import {
    useEffect,
    useId,
    useRef,
    type PropsWithChildren,
    type ReactNode,
} from 'react';
import { cn } from '@/lib/utils/cn';

export type BottomSheetProps = PropsWithChildren<{
    open: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    footer?: ReactNode;
    className?: string;
}>;

export function BottomSheet({
    open,
    onClose,
    title,
    description,
    footer,
    children,
    className,
}: BottomSheetProps) {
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
            className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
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
                    'relative z-10 flex max-h-[90dvh] w-full flex-col rounded-t-3xl border border-border bg-surface text-foreground shadow-[var(--shadow-overlay)] focus:outline-none sm:max-w-md sm:rounded-2xl',
                    className,
                )}
            >
                <div
                    aria-hidden="true"
                    className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-border sm:hidden"
                />
                <div className="flex items-start justify-between gap-4 border-b border-border px-5 pt-4 pb-3.5 sm:px-6 sm:pt-5">
                    <div className="min-w-0 space-y-1">
                        <h2
                            id={titleId}
                            className="text-lg font-semibold leading-snug tracking-tight"
                        >
                            {title}
                        </h2>
                        {description ? (
                            <p
                                id={descriptionId}
                                className="text-sm text-muted-foreground"
                            >
                                {description}
                            </p>
                        ) : null}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close sheet"
                        className="-mt-1 -mr-2 inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground"
                    >
                        <X className="h-5 w-5" aria-hidden="true" />
                    </button>
                </div>

                <div className="overflow-y-auto px-5 py-4 sm:px-6">
                    {children}
                </div>

                {footer ? (
                    <div className="border-t border-border px-5 py-3.5 pb-safe sm:px-6">
                        {footer}
                    </div>
                ) : (
                    <div className="pb-safe" />
                )}
            </div>
        </div>
    );
}
