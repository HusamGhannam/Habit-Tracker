import type {
    ActivityRegistrationDevOutcome,
    EntryCreatePayload,
    EntryDeleteDevOutcome,
    EntryDeleteResponse,
    EntryDetailsResult,
    EntryEditDevOutcome,
    EntryMutationResponse,
    EntryUpdatePayload,
} from '@/features/entries/types/entry.types';
import { createApiClient } from '@/lib/api/client';

const api = createApiClient();

export interface RegisterActivityOptions {
    habitId: number;
    payload: EntryCreatePayload;
    idempotencyKey: string;
    simulateOutcome?: ActivityRegistrationDevOutcome;
}

export async function registerActivity({
    habitId,
    payload,
    idempotencyKey,
    simulateOutcome,
}: RegisterActivityOptions): Promise<EntryMutationResponse> {
    if (import.meta.env.DEV) {
        const { registerMockHabitEntry } = await import('@/mocks/habitsMock');
        return registerMockHabitEntry(
            habitId,
            payload,
            idempotencyKey,
            simulateOutcome,
        );
    }

    const response = await api.post<EntryMutationResponse>(
        `/habits/${habitId}/entries`,
        payload,
        {
            headers: {
                'Idempotency-Key': idempotencyKey,
            },
        },
    );
    return response.data;
}

export interface FetchEntryDetailsOptions {
    entryId: number;
    signal?: AbortSignal;
}

function readEtagHeader(headers: unknown): string | null {
    if (!headers || typeof headers !== 'object') return null;
    const record = headers as Record<string, unknown>;
    const raw = record['etag'] ?? record['ETag'];
    if (typeof raw === 'string' && raw.trim().length > 0) {
        return raw.trim();
    }
    if (
        'get' in headers &&
        typeof (headers as { get?: unknown }).get === 'function'
    ) {
        const val = (headers as { get: (k: string) => unknown }).get('etag');
        if (typeof val === 'string' && val.trim().length > 0) {
            return val.trim();
        }
    }
    return null;
}

export async function fetchEntryDetails({
    entryId,
    signal,
}: FetchEntryDetailsOptions): Promise<EntryDetailsResult> {
    if (import.meta.env.DEV) {
        const { fetchMockEntryDetails } = await import('@/mocks/habitsMock');
        return fetchMockEntryDetails(entryId);
    }

    const response = await api.get<{
        data: EntryDetailsResult['entry'];
        meta?: EntryDetailsResult['meta'];
    }>(`/entries/${entryId}`, { signal });

    return {
        entry: response.data.data,
        meta: response.data.meta,
        etag: readEtagHeader(response.headers),
    };
}

export interface UpdateEntryOptions {
    entryId: number;
    payload: EntryUpdatePayload;
    simulateOutcome?: EntryEditDevOutcome;
}

export async function updateEntry({
    entryId,
    payload,
    simulateOutcome,
}: UpdateEntryOptions): Promise<EntryMutationResponse> {
    if (import.meta.env.DEV) {
        const { updateMockEntry } = await import('@/mocks/habitsMock');
        return updateMockEntry(entryId, payload, simulateOutcome);
    }

    const response = await api.patch<EntryMutationResponse>(
        `/entries/${entryId}`,
        payload,
    );
    return response.data;
}

export interface DeleteEntryOptions {
    entryId: number;
    ifMatch: string;
    simulateOutcome?: EntryDeleteDevOutcome;
}

export async function deleteEntry({
    entryId,
    ifMatch,
    simulateOutcome,
}: DeleteEntryOptions): Promise<EntryDeleteResponse> {
    if (import.meta.env.DEV) {
        const { deleteMockEntry } = await import('@/mocks/habitsMock');
        return deleteMockEntry(entryId, ifMatch, simulateOutcome);
    }

    const response = await api.delete<EntryDeleteResponse>(
        `/entries/${entryId}`,
        {
            headers: {
                'If-Match': ifMatch,
            },
        },
    );
    return response.data;
}
