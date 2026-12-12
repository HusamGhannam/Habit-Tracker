import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import type { Target } from '@/features/habits/types/habit.types';
import {
    formatDecimalString,
    formatFrequencyLabel,
} from '@/lib/format/numbers';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface UnusualAmountDialogProps {
    open: boolean;
    habitName: string;
    unit: string;
    enteredAmount: string;
    applicableTarget: Target | null;
    isSubmitting?: boolean;
    confirmLabel?: string;
    onConfirm: () => void;
    onCancel: () => void;
}

export function UnusualAmountDialog({
    open,
    habitName,
    unit,
    enteredAmount,
    applicableTarget,
    isSubmitting = false,
    confirmLabel,
    onConfirm,
    onCancel,
}: UnusualAmountDialogProps) {
    const formattedEntered = formatDecimalString(enteredAmount);
    const formattedTarget = applicableTarget
        ? formatDecimalString(applicableTarget.amount)
        : null;

    return (
        <Dialog
            open={open}
            onClose={() => {
                if (!isSubmitting) onCancel();
            }}
            title="Double-check this amount"
            description="This entry is unusually large compared with the target for that date. Valid amounts are still allowed if intentional."
            footer={
                <>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onCancel}
                        disabled={isSubmitting}
                    >
                        Edit amount
                    </Button>
                    <Button
                        type="button"
                        variant="primary"
                        onClick={onConfirm}
                        loading={isSubmitting}
                    >
                        {confirmLabel ??
                            `Log ${formattedEntered} ${unit} anyway`}
                    </Button>
                </>
            }
        >
            <div className="flex items-start gap-3 rounded-xl border border-warning/35 bg-warning/10 p-4 text-sm">
                <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0 text-warning"
                    strokeWidth={ICON_STROKE}
                    aria-hidden="true"
                />
                <div className="space-y-1.5">
                    <p className="font-medium text-foreground">
                        You entered{' '}
                        <span className="tabular-nums font-semibold">
                            {formattedEntered} {unit}
                        </span>{' '}
                        for {habitName}.
                    </p>
                    {formattedTarget && applicableTarget ? (
                        <p className="text-xs leading-relaxed text-muted-foreground">
                            That is more than 5× the{' '}
                            {formatFrequencyLabel(
                                applicableTarget.period,
                            ).toLowerCase()}{' '}
                            target of{' '}
                            <span className="tabular-nums font-medium text-foreground">
                                {formattedTarget} {unit}
                            </span>{' '}
                            for the selected time.
                        </p>
                    ) : null}
                </div>
            </div>
        </Dialog>
    );
}
