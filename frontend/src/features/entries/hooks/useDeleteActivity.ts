import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import {
    deleteEntry,
    fetchEntryDetails,
} from '@/features/entries/api/entriesApi';
import { invalidateAndRefreshAfterEntryMutation } from '@/features/entries/hooks/entryQueryInvalidation';
import { getEntryDetailsQueryKey } from '@/features/entries/hooks/useActivityDetails';
import type {
    Entry,
    EntryDeleteDevOutcome,
    EntryDetailsResult,
} from '@/features/entries/types/entry.types';
import { normalizeApiError, type NormalizedApiError } from '@/lib/api/errors';

export interface UseDeleteActivityOptions {
    entry: Entry | null;
    etag: string | null;
    unit?: string;
    simulateOutcome?: EntryDeleteDevOutcome;
    onRefreshDetails: () => Promise<EntryDetailsResult | null>;
    onDeleted: (deletedEntryId: number, habitId: number) => void;
    onClose: () => void;
}

export function useDeleteActivity({
    entry,
    etag,
    unit = '',
    simulateOutcome,
    onRefreshDetails,
    onDeleted,
    onClose,
}: UseDeleteActivityOptions) {
    const queryClient = useQueryClient();
    const { notify } = useToast();

    const [error, setError] = useState<NormalizedApiError | null>(null);
    const [statusNote, setStatusNote] = useState<string | null>(null);
    const [isReconciling, setIsReconciling] = useState(false);

    const mutation = useMutation({
        mutationFn: deleteEntry,
    });

    const resetState = useCallback(() => {
        setError(null);
        setStatusNote(null);
    }, []);

    const confirmDelete = useCallback(async () => {
        if (!entry || mutation.isPending || isReconciling) return;
        setError(null);
        setStatusNote(null);

        let activeEtag = etag?.trim() || null;

        // If ETag was not yet captured from GET /entries/{entry}, fetch it explicitly;
        // never fabricate an ETag client-side.
        if (!activeEtag && simulateOutcome !== 'missing_precondition') {
            try {
                const latest = await onRefreshDetails();
                activeEtag = latest?.etag?.trim() || null;
            } catch (refreshErr) {
                const normalized = normalizeApiError(refreshErr);
                if (normalized.status === 404) {
                    await invalidateAndRefreshAfterEntryMutation(
                        queryClient,
                        entry.habit_id,
                        entry.id,
                        { deleted: true },
                    );
                    notify('This activity had already been deleted.', 'info');
                    onDeleted(entry.id, entry.habit_id);
                    onClose();
                    return;
                }
                setError(normalized);
                return;
            }
        }

        if (!activeEtag && simulateOutcome !== 'missing_precondition') {
            setError({
                status: 428,
                code: 'ETAG_MISSING',
                message:
                    'Could not obtain the required version tag (ETag) from the server. Reload the entry details and try again.',
                isUncertain: false,
            });
            return;
        }

        try {
            const response = await mutation.mutateAsync({
                entryId: entry.id,
                ifMatch: activeEtag ?? '',
                simulateOutcome: import.meta.env.DEV
                    ? simulateOutcome
                    : undefined,
            });

            const refreshed = await invalidateAndRefreshAfterEntryMutation(
                queryClient,
                entry.habit_id,
                response.data.deleted_entry_id,
                { deleted: true },
            );

            const amountSummary = unit
                ? `${entry.amount} ${unit} activity deleted.`
                : 'Activity deleted.';

            if (!refreshed) {
                notify(
                    `${amountSummary} Latest totals could not refresh yet.`,
                    'info',
                );
            } else {
                notify(amountSummary, 'success');
            }

            onDeleted(response.data.deleted_entry_id, entry.habit_id);
            onClose();
        } catch (rawError) {
            const normalized = normalizeApiError(rawError);

            if (normalized.status === 404) {
                await invalidateAndRefreshAfterEntryMutation(
                    queryClient,
                    entry.habit_id,
                    entry.id,
                    { deleted: true },
                );
                notify('This activity was already deleted.', 'info');
                onDeleted(entry.id, entry.habit_id);
                onClose();
                return;
            }

            if (
                normalized.code === 'PRECONDITION_FAILED' ||
                normalized.code === 'VERSION_REQUIRED' ||
                normalized.status === 412 ||
                normalized.status === 428
            ) {
                try {
                    await onRefreshDetails();
                } catch (refreshErr) {
                    const refreshNorm = normalizeApiError(refreshErr);
                    if (refreshNorm.status === 404) {
                        await invalidateAndRefreshAfterEntryMutation(
                            queryClient,
                            entry.habit_id,
                            entry.id,
                            { deleted: true },
                        );
                        notify('This activity was already deleted.', 'info');
                        onDeleted(entry.id, entry.habit_id);
                        onClose();
                        return;
                    }
                }
                setError(normalized);
                setStatusNote(
                    'We fetched the latest entry version so you can review it before confirming deletion.',
                );
                return;
            }

            setError(normalized);
        }
    }, [
        entry,
        mutation,
        isReconciling,
        etag,
        simulateOutcome,
        onRefreshDetails,
        queryClient,
        notify,
        unit,
        onDeleted,
        onClose,
    ]);

    const reconcileUncertainDelete = useCallback(async () => {
        if (!entry || isReconciling) return;
        setIsReconciling(true);
        try {
            const latest = await fetchEntryDetails({ entryId: entry.id });
            queryClient.setQueryData(getEntryDetailsQueryKey(entry.id), latest);
            setError(null);
            setStatusNote(
                `Checked server: this activity (v${latest.entry.version}) is still present in your history. You can confirm deletion again when ready.`,
            );
        } catch (err) {
            const norm = normalizeApiError(err);
            if (norm.status === 404) {
                await invalidateAndRefreshAfterEntryMutation(
                    queryClient,
                    entry.habit_id,
                    entry.id,
                    { deleted: true },
                );
                notify(
                    'Confirmed on the server: this activity was permanently deleted.',
                    'success',
                );
                onDeleted(entry.id, entry.habit_id);
                onClose();
                return;
            }
            setError(norm);
        } finally {
            setIsReconciling(false);
        }
    }, [entry, isReconciling, queryClient, notify, onDeleted, onClose]);

    return {
        isPending: mutation.isPending || isReconciling,
        isUncertain: Boolean(error?.isUncertain),
        error,
        statusNote,
        confirmDelete,
        reconcileUncertainDelete,
        resetState,
    };
}
