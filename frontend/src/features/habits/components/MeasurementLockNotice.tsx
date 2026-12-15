import { Lock } from 'lucide-react';
import { ICON_STROKE } from '@/lib/icons/habit-icons';
import { findPredefinedUnit } from '@/lib/measurement/units';

export interface MeasurementLockNoticeProps {
    unit: string;
    allowsDecimal: boolean;
}

export function MeasurementLockNotice({
    unit,
    allowsDecimal,
}: MeasurementLockNoticeProps) {
    const predefined = findPredefinedUnit(unit);
    const unitLabel = predefined ? `${predefined.label} (${unit})` : unit;

    return (
        <div className="rounded-xl border border-border bg-surface-muted/65 p-4">
            <div className="flex items-start gap-3">
                <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground"
                >
                    <Lock className="h-4 w-4" strokeWidth={ICON_STROKE} />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <p className="text-sm font-semibold text-foreground">
                            {unitLabel}
                        </p>
                        <span
                            aria-hidden="true"
                            className="text-xs text-muted-foreground"
                        >
                            ·
                        </span>
                        <span className="text-xs font-medium text-muted-foreground">
                            {allowsDecimal
                                ? 'Allows decimals (up to 3 places)'
                                : 'Whole numbers only'}
                        </span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                        This measurement unit is locked because the habit has
                        recorded activity. Changing it would affect the meaning
                        of historical data.
                    </p>
                </div>
            </div>
        </div>
    );
}
