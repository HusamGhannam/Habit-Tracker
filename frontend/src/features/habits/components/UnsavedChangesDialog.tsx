import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';

export interface UnsavedChangesDialogProps {
    open: boolean;
    onKeepEditing: () => void;
    onDiscard: () => void;
}

export function UnsavedChangesDialog({
    open,
    onKeepEditing,
    onDiscard,
}: UnsavedChangesDialogProps) {
    return (
        <ConfirmationDialog
            open={open}
            onClose={onKeepEditing}
            onConfirm={onDiscard}
            title="Discard your changes?"
            description="Your unsaved changes will be lost."
            confirmLabel="Discard changes"
            cancelLabel="Keep editing"
            tone="destructive"
        />
    );
}
