import { MessageSquarePlus } from 'lucide-react';
import { useId } from 'react';
import { FormFieldError } from '@/components/feedback/FormFieldError';
import { Label } from '@/components/ui/Label';
import { Textarea } from '@/components/ui/Textarea';
import { MAX_ACTIVITY_NOTE_LENGTH } from '@/features/entries/schemas/activityForm.schema';
import { ICON_STROKE } from '@/lib/icons/habit-icons';

export interface ActivityNoteFieldProps {
    expanded: boolean;
    onExpandedChange: (expanded: boolean) => void;
    value: string;
    onChange: (value: string) => void;
    onBlur?: () => void;
    disabled?: boolean;
    error?: string;
}

export function ActivityNoteField({
    expanded,
    onExpandedChange,
    value,
    onChange,
    onBlur,
    disabled = false,
    error,
}: ActivityNoteFieldProps) {
    const textareaId = useId();
    const errorId = useId();
    const hasContent = value.trim().length > 0;

    if (!expanded && !hasContent && !error) {
        return (
            <div>
                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onExpandedChange(true)}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                    <MessageSquarePlus
                        className="h-4 w-4 shrink-0"
                        strokeWidth={ICON_STROKE}
                        aria-hidden="true"
                    />
                    <span>Add note (optional)</span>
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
                <Label htmlFor={textareaId}>Note (optional)</Label>
                {!hasContent ? (
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onExpandedChange(false)}
                        className="min-h-11 cursor-pointer rounded-md px-2.5 text-xs font-medium text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                    >
                        Hide note
                    </button>
                ) : (
                    <span className="text-xs tabular-nums text-muted-foreground">
                        {value.length} / {MAX_ACTIVITY_NOTE_LENGTH}
                    </span>
                )}
            </div>
            <Textarea
                id={textareaId}
                rows={3}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                onBlur={onBlur}
                disabled={disabled}
                invalid={Boolean(error)}
                aria-invalid={Boolean(error) || undefined}
                aria-describedby={error ? errorId : undefined}
                placeholder="Context, mood, or a small reminder for later..."
            />
            <FormFieldError id={errorId} message={error} />
        </div>
    );
}
