import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import {
    formatTimezoneDisplayName,
    formatTimezoneOffsetLabel,
} from '@/lib/timezones/timezones';

export interface TimezoneChangeDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    currentTimezone: string;
    nextTimezone: string;
    hasExistingPending?: boolean;
    pending?: boolean;
}

export function TimezoneChangeDialog({
    open,
    onClose,
    onConfirm,
    currentTimezone,
    nextTimezone,
    hasExistingPending = false,
    pending = false,
}: TimezoneChangeDialogProps) {
    const nextOffset = formatTimezoneOffsetLabel(nextTimezone);

    return (
        <Dialog
            open={open}
            onClose={onClose}
            title="Schedule timezone change?"
            description="Your current tracking day stays protected until midnight."
            footer={
                <>
                    <Button
                        type="button"
                        variant="outline"
                        disabled={pending}
                        onClick={onClose}
                    >
                        Keep current schedule
                    </Button>
                    <Button type="button" loading={pending} onClick={onConfirm}>
                        Schedule timezone
                    </Button>
                </>
            }
        >
            <div className="space-y-3 text-sm text-foreground">
                <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5 space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground">
                        Current active timezone
                    </p>
                    <p className="font-medium">
                        {formatTimezoneDisplayName(currentTimezone)}
                    </p>
                    <p className="pt-1 text-xs font-medium text-muted-foreground">
                        New tracking timezone
                    </p>
                    <p className="font-semibold text-primary">
                        {formatTimezoneDisplayName(nextTimezone)}
                        {nextOffset ? ` (${nextOffset})` : ''}
                    </p>
                </div>

                <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground">
                    <li>
                        Today’s daily, weekly, and monthly calculations continue
                        using <strong>{currentTimezone}</strong> until your
                        current local day ends.
                    </li>
                    <li>
                        Any pending habit target transitions are automatically
                        aligned to the new timezone boundary.
                    </li>
                    {hasExistingPending ? (
                        <li>
                            This replaces your currently scheduled pending
                            timezone change.
                        </li>
                    ) : null}
                </ul>
            </div>
        </Dialog>
    );
}
