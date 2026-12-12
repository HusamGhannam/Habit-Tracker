import {
    useEffect,
    useId,
    useRef,
    useState,
    type KeyboardEvent,
    type ReactNode,
} from 'react';
import { cn } from '@/lib/utils/cn';

export interface DropdownMenuItem {
    id: string;
    label: string;
    icon?: ReactNode;
    destructive?: boolean;
    disabled?: boolean;
    onSelect: () => void;
}

export interface DropdownMenuProps {
    triggerLabel: string;
    triggerIcon?: ReactNode;
    items: readonly DropdownMenuItem[];
    align?: 'left' | 'right';
    className?: string;
}

export function DropdownMenu({
    triggerLabel,
    triggerIcon,
    items,
    align = 'right',
    className,
}: DropdownMenuProps) {
    const [open, setOpen] = useState(false);
    const menuId = useId();
    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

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

        const handleKeyDown = (event: globalThis.KeyboardEvent) => {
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

    useEffect(() => {
        if (!open) return;
        const firstEnabled = itemRefs.current.find((el) => el && !el.disabled);
        firstEnabled?.focus();
    }, [open]);

    const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const enabled = itemRefs.current.filter((el): el is HTMLButtonElement =>
            Boolean(el && !el.disabled),
        );
        if (enabled.length === 0) return;

        const currentIndex = enabled.indexOf(
            document.activeElement as HTMLButtonElement,
        );

        if (event.key === 'ArrowDown') {
            event.preventDefault();
            const next = enabled[(currentIndex + 1) % enabled.length];
            next?.focus();
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            const prev =
                enabled[(currentIndex - 1 + enabled.length) % enabled.length];
            prev?.focus();
        } else if (event.key === 'Home') {
            event.preventDefault();
            enabled[0]?.focus();
        } else if (event.key === 'End') {
            event.preventDefault();
            enabled[enabled.length - 1]?.focus();
        }
    };

    return (
        <div
            ref={containerRef}
            className={cn('relative inline-block text-left', className)}
        >
            <button
                ref={triggerRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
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
                    id={menuId}
                    role="menu"
                    onKeyDown={handleMenuKeyDown}
                    className={cn(
                        'absolute z-40 mt-2 min-w-52 rounded-xl border border-border bg-surface p-1.5 shadow-[var(--shadow-md)]',
                        align === 'right' ? 'right-0' : 'left-0',
                    )}
                >
                    {items.map((item, index) => (
                        <button
                            key={item.id}
                            ref={(el) => {
                                itemRefs.current[index] = el;
                            }}
                            type="button"
                            role="menuitem"
                            disabled={item.disabled}
                            onClick={() => {
                                item.onSelect();
                                setOpen(false);
                                triggerRef.current?.focus();
                            }}
                            className={cn(
                                'flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium transition-colors focus:outline-none focus-visible:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-45',
                                item.destructive
                                    ? 'text-destructive hover:bg-destructive-bg'
                                    : 'text-foreground hover:bg-surface-hover',
                            )}
                        >
                            {item.icon ? (
                                <span
                                    aria-hidden="true"
                                    className="inline-flex shrink-0"
                                >
                                    {item.icon}
                                </span>
                            ) : null}
                            <span>{item.label}</span>
                        </button>
                    ))}
                </div>
            ) : null}
        </div>
    );
}
