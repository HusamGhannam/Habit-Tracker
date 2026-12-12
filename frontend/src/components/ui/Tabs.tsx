import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export interface TabItem<T extends string = string> {
    value: T;
    label: string;
    content: ReactNode;
    disabled?: boolean;
}

export interface TabsProps<T extends string = string> {
    items: readonly TabItem<T>[];
    value: T;
    onValueChange: (value: T) => void;
    ariaLabel: string;
    className?: string;
}

export function Tabs<T extends string>({
    items,
    value,
    onValueChange,
    ariaLabel,
    className,
}: TabsProps<T>) {
    const baseId = useId();
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const enabledIndices = items
            .map((item, idx) => (item.disabled ? -1 : idx))
            .filter((idx) => idx >= 0);

        if (enabledIndices.length === 0) return;

        const currentIndex = items.findIndex((item) => item.value === value);
        const pos = enabledIndices.indexOf(currentIndex);

        if (event.key === 'ArrowRight') {
            event.preventDefault();
            const nextIdx = enabledIndices[(pos + 1) % enabledIndices.length]!;
            const nextItem = items[nextIdx];
            if (nextItem) {
                onValueChange(nextItem.value);
                tabRefs.current[nextIdx]?.focus();
            }
        } else if (event.key === 'ArrowLeft') {
            event.preventDefault();
            const prevIdx =
                enabledIndices[
                    (pos - 1 + enabledIndices.length) % enabledIndices.length
                ]!;
            const prevItem = items[prevIdx];
            if (prevItem) {
                onValueChange(prevItem.value);
                tabRefs.current[prevIdx]?.focus();
            }
        } else if (event.key === 'Home') {
            event.preventDefault();
            const firstIdx = enabledIndices[0]!;
            const firstItem = items[firstIdx];
            if (firstItem) {
                onValueChange(firstItem.value);
                tabRefs.current[firstIdx]?.focus();
            }
        } else if (event.key === 'End') {
            event.preventDefault();
            const lastIdx = enabledIndices[enabledIndices.length - 1]!;
            const lastItem = items[lastIdx];
            if (lastItem) {
                onValueChange(lastItem.value);
                tabRefs.current[lastIdx]?.focus();
            }
        }
    };

    return (
        <div className={cn('space-y-4', className)}>
            <div
                role="tablist"
                aria-label={ariaLabel}
                onKeyDown={handleKeyDown}
                className="flex gap-1 overflow-x-auto border-b border-border"
            >
                {items.map((item, index) => {
                    const selected = item.value === value;
                    const tabId = `${baseId}-tab-${item.value}`;
                    const panelId = `${baseId}-panel-${item.value}`;

                    return (
                        <button
                            key={item.value}
                            ref={(el) => {
                                tabRefs.current[index] = el;
                            }}
                            id={tabId}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            aria-controls={panelId}
                            tabIndex={selected ? 0 : -1}
                            disabled={item.disabled}
                            onClick={() => onValueChange(item.value)}
                            className={cn(
                                '-mb-px min-h-11 shrink-0 cursor-pointer border-b-2 px-4 text-sm font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-45',
                                selected
                                    ? 'border-primary text-primary'
                                    : 'border-transparent text-muted-foreground hover:text-foreground',
                            )}
                        >
                            {item.label}
                        </button>
                    );
                })}
            </div>

            {items.map((item) => {
                const selected = item.value === value;
                const tabId = `${baseId}-tab-${item.value}`;
                const panelId = `${baseId}-panel-${item.value}`;

                if (!selected) return null;

                return (
                    <div
                        key={item.value}
                        id={panelId}
                        role="tabpanel"
                        aria-labelledby={tabId}
                        tabIndex={0}
                        className="focus:outline-none"
                    >
                        {item.content}
                    </div>
                );
            })}
        </div>
    );
}
