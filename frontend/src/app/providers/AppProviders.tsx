import { QueryClientProvider } from '@tanstack/react-query';
import { useState, type PropsWithChildren } from 'react';
import { ToastProvider } from '@/components/ui/Toast';
import { AuthSessionProvider } from '@/lib/auth/session';
import { createQueryClient } from '@/lib/query/client';
import { ErrorBoundary } from './ErrorBoundary';

export function AppProviders({ children }: PropsWithChildren) {
    const [queryClient] = useState(createQueryClient);

    return (
        <ErrorBoundary>
            <QueryClientProvider client={queryClient}>
                <AuthSessionProvider>
                    <ToastProvider>{children}</ToastProvider>
                </AuthSessionProvider>
            </QueryClientProvider>
        </ErrorBoundary>
    );
}
