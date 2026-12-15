import { Minus, Plus } from 'lucide-react';
import { forwardRef, useId } from 'react';
import { FormFieldError } from '@/components/feedback/FormFieldError';
import { Label } from '@/components/ui/Label';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { getDefaultStepAmount } from '@/lib/measurement/units';
import { cn } from '@/lib/utils/cn';

export interface AmountInputProps {
    value: string;
    onChange: (value: string) => void;
    onBlur?: () => void;
    unit: string;
    allowsDecimal: boolean;
    disabled?: boolean;
    error?: string;
    canStepMinus: boolean;
    canStepPlus: boolean;
    onStepMinus: () => void;
    onStepPlus: () => void;
}

export const AmountInput = forwardRef<HTMLInputElement, AmountInputProps>(
    function AmountInput(
        {
            value,
            onChange,
            onBlur,
            unit,
            allowsDecimal,
            disabled = false,
            error,
            canStepMinus,
            canStepPlus,
            onStepMinus,
            onStepPlus,
        },
        ref,
    ) {
        const inputId = useId();
        const hintId = useId();
        const errorId = useId();
        const stepLabel = getDefaultStepAmount(unit, allowsDecimal);

        return (
            <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                    <Label htmlFor={inputId} required>
                        Amount
                    </Label>
                    <span id={hintId} className="text-xs text-muted-foreground">
                        {allowsDecimal
                            ? 'Up to 3 decimal places'
                            : 'Whole numbers only'}
                    </span>
                </div>

                <div className="flex items-stretch gap-2">
                    <button
                        type="button"
                        onClick={onStepMinus}
                        disabled={disabled || !canStepMinus}
                        aria-label={`Decrease amount by ${stepLabel} ${unit}`}
                        className="inline-flex min-h-12 min-w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface text-foreground transition-colors duration-150 hover:bg-surface-hover disabled:cursor-not-allowed disabled:border-disabled-border disabled:bg-disabled disabled:text-disabled-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                        <Minus
                            className="h-4 w-4"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                    </button>

                    <div
                        className={cn(
                            'flex min-h-12 flex-1 items-center gap-2 rounded-xl border bg-surface px-3.5 transition-colors duration-150 focus-within:outline-none',
                            error
                                ? 'border-destructive focus-within:border-destructive'
                                : 'border-border focus-within:border-primary',
                            disabled &&
                                'border-disabled-border bg-disabled text-disabled-foreground',
                        )}
                    >
                        <input
                            ref={ref}
                            id={inputId}
                            name="amount"
                            type="text"
                            inputMode={allowsDecimal ? 'decimal' : 'numeric'}
                            autoComplete="off"
                            placeholder={allowsDecimal ? '0.0' : '0'}
                            value={value}
                            onChange={(event) => onChange(event.target.value)}
                            onBlur={onBlur}
                            disabled={disabled}
                            aria-required="true"
                            aria-invalid={Boolean(error) || undefined}
                            aria-describedby={
                                error ? `${errorId} ${hintId}` : hintId
                            }
                            className="w-full min-w-0 bg-transparent py-2 text-2xl font-semibold tabular-nums tracking-tight text-foreground placeholder:text-muted-foreground/60 focus:outline-none disabled:cursor-not-allowed"
                        />
                        <span className="shrink-0 text-sm font-medium text-muted-foreground">
                            {unit}
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={onStepPlus}
                        disabled={disabled || !canStepPlus}
                        aria-label={`Increase amount by ${stepLabel} ${unit}`}
                        className="inline-flex min-h-12 min-w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface text-foreground transition-colors duration-150 hover:bg-surface-hover disabled:cursor-not-allowed disabled:border-disabled-border disabled:bg-disabled disabled:text-disabled-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                        <Plus
                            className="h-4 w-4"
                            strokeWidth={ICON_STROKE}
                            aria-hidden="true"
                        />
                    </button>
                </div>

                <FormFieldError id={errorId} message={error} />
            </div>
        );
    },
);
