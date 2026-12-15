import { Button } from '@/components/ui/Button';

export interface HabitFormActionsProps {
    mode: 'create' | 'edit';
    isSubmitting: boolean;
    disabled?: boolean;
    onCancel: () => void;
}

export function HabitFormActions({
    mode,
    isSubmitting,
    disabled = false,
    onCancel,
}: HabitFormActionsProps) {
    const primaryLabel = mode === 'create' ? 'Create habit' : 'Save changes';

    return (
        <div className="sticky bottom-0 z-20 -mx-4 border-t border-border bg-surface/95 px-4 py-3 pb-safe backdrop-blur-md sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
                <Button
                    type="button"
                    variant="outline"
                    disabled={isSubmitting}
                    onClick={onCancel}
                    className="w-full sm:w-auto"
                >
                    Cancel
                </Button>
                <Button
                    type="submit"
                    variant="primary"
                    loading={isSubmitting}
                    disabled={disabled || isSubmitting}
                    className="w-full sm:w-auto"
                >
                    {primaryLabel}
                </Button>
            </div>
        </div>
    );
}
