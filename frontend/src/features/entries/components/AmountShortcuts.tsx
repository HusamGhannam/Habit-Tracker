import { useMemo } from 'react';
import { formatDecimalString } from '@/lib/format/numbers';
import {
    compareDecimalStrings,
    getAmountShortcuts,
    validateTargetAmountString,
} from '@/lib/measurement/units';
import { cn } from '@/lib/utils/cn';

export interface AmountShortcutsProps {
    unit: string;
    allowsDecimal: boolean;
    targetAmount?: string | null;
    remainingAmount?: string | null;
    isInsideCurrentPeriod: boolean;
    currentAmount: string;
    disabled?: boolean;
    onSelect: (amount: string) => void;
}

export function AmountShortcuts({
    unit,
    allowsDecimal,
    targetAmount,
    remainingAmount,
    isInsideCurrentPeriod,
    currentAmount,
    disabled = false,
    onSelect,
}: AmountShortcutsProps) {
    const presets = useMemo(
        () => getAmountShortcuts(unit, allowsDecimal, targetAmount),
        [unit, allowsDecimal, targetAmount],
    );

    const eligibleRemaining = useMemo(() => {
        if (!isInsideCurrentPeriod || !remainingAmount) return null;
        if (compareDecimalStrings(remainingAmount, '0') !== 1) return null;
        const validation = validateTargetAmountString(
            remainingAmount,
            allowsDecimal,
        );
        return validation.ok ? validation.normalized : null;
    }, [isInsideCurrentPeriod, remainingAmount, allowsDecimal]);

    if (presets.length === 0 && !eligibleRemaining) {
        return null;
    }

    return (
        <div
            role="group"
            aria-label="Quick amount shortcuts"
            className="space-y-1.5"
        >
            <p className="text-xs font-medium text-muted-foreground">
                Quick amounts
            </p>
            <div className="flex flex-wrap gap-2">
                {presets.map((preset) => {
                    const isSelected = currentAmount.trim() === preset;
                    return (
                        <button
                            key={preset}
                            type="button"
                            disabled={disabled}
                            onClick={() => onSelect(preset)}
                            aria-pressed={isSelected}
                            className={cn(
                                'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-3.5 text-sm font-medium tabular-nums whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
                                isSelected
                                    ? 'border-primary bg-primary-subtle text-primary'
                                    : 'border-border bg-surface text-foreground hover:bg-surface-hover',
                            )}
                        >
                            +{formatDecimalString(preset)} {unit}
                        </button>
                    );
                })}

                {eligibleRemaining ? (
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onSelect(eligibleRemaining)}
                        aria-pressed={
                            currentAmount.trim() === eligibleRemaining
                        }
                        className={cn(
                            'inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-3.5 text-sm font-medium tabular-nums whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
                            currentAmount.trim() === eligibleRemaining
                                ? 'border-primary bg-primary-subtle text-primary'
                                : 'border-border bg-surface-muted/70 text-foreground hover:bg-surface-hover',
                        )}
                    >
                        Remaining ({formatDecimalString(eligibleRemaining)})
                    </button>
                ) : null}
            </div>
        </div>
    );
}
