import axios from 'axios';
import type { components } from '@/lib/api/generated/schema';

export type ApiErrorResponse = components['schemas']['Error'];

export interface NormalizedApiError {
    status: number | null;
    code: string;
    message: string;
    fields?: Record<string, string[]>;
    isUncertain: boolean;
}

export function normalizeApiError(error: unknown): NormalizedApiError {
    if (axios.isAxiosError(error)) {
        if (!error.response) {
            return {
                status: null,
                code: 'NETWORK_ERROR',
                message:
                    'We couldn’t reach the server. Check your connection and try again.',
                isUncertain: true,
            };
        }

        const status = error.response.status;
        const payload = error.response.data as
            Partial<ApiErrorResponse> | undefined;
        const body = payload?.error;

        if (body && typeof body.code === 'string') {
            return {
                status,
                code: body.code,
                message: body.message || 'The request could not be completed.',
                fields: body.fields,
                isUncertain: status >= 500,
            };
        }

        return {
            status,
            code: status === 401 ? 'UNAUTHENTICATED' : 'HTTP_ERROR',
            message:
                status === 401
                    ? 'Your session has expired. Please sign in again.'
                    : 'Something went wrong while communicating with the server.',
            isUncertain: status >= 500,
        };
    }

    if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        'status' in error &&
        'message' in error &&
        'isUncertain' in error
    ) {
        const candidate = error as NormalizedApiError;
        return {
            status: candidate.status,
            code: String(candidate.code),
            message: String(candidate.message),
            fields: candidate.fields,
            isUncertain: Boolean(candidate.isUncertain),
        };
    }

    if (error instanceof Error) {
        return {
            status: null,
            code: 'UNKNOWN_ERROR',
            message: error.message,
            isUncertain: false,
        };
    }

    return {
        status: null,
        code: 'UNKNOWN_ERROR',
        message: 'An unexpected error occurred.',
        isUncertain: false,
    };
}
