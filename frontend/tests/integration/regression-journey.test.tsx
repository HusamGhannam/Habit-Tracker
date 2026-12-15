import { QueryClientProvider } from '@tanstack/react-query';
import {
    fireEvent,
    render,
    screen,
    waitFor,
    within,
} from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { routes } from '@/app/router/routes';
import { ToastProvider } from '@/components/ui/Toast';
import { AuthSessionProvider } from '@/lib/auth/session';
import { createQueryClient } from '@/lib/query/client';
import { resetMockAuthStore } from '@/mocks/authMock';
import { resetMockHabitsStore } from '@/mocks/habitsMock';

beforeEach(() => {
    resetMockAuthStore();
    resetMockHabitsStore();
});

describe('Phase 12 full multi-screen user journey regression', () => {
    it('completes Dashboard -> Create Habit -> Quick Log -> History -> Analytics -> Settings -> Sign Out coherently', async () => {
        const queryClient = createQueryClient();
        const router = createMemoryRouter(routes, {
            initialEntries: ['/habits'],
        });

        render(
            <QueryClientProvider client={queryClient}>
                <AuthSessionProvider>
                    <ToastProvider>
                        <RouterProvider router={router} />
                    </ToastProvider>
                </AuthSessionProvider>
            </QueryClientProvider>,
        );

        // 1. Dashboard loads
        expect(
            await screen.findByText('2 of 6 targets achieved'),
        ).toBeVisible();

        // 2. Navigate to Create Habit and create a habit
        fireEvent.click(screen.getByRole('link', { name: 'Create habit' }));
        expect(
            await screen.findByRole('heading', {
                name: 'Start something good.',
            }),
        ).toBeVisible();

        fireEvent.change(screen.getByLabelText(/Habit name/i), {
            target: { value: 'Practice guitar' },
        });
        fireEvent.change(
            screen.getByRole('combobox', { name: /Measurement unit/i }),
            {
                target: { value: 'minutes' },
            },
        );
        fireEvent.change(screen.getByLabelText(/Target amount/i), {
            target: { value: '20' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Create habit' }));

        // 3. Returns to Dashboard with newly created habit and logs activity
        expect(
            await screen.findByText('2 of 7 targets achieved'),
        ).toBeVisible();
        expect(
            screen.getByRole('article', { name: 'Practice guitar' }),
        ).toBeVisible();

        fireEvent.click(
            screen.getByRole('button', {
                name: 'Log activity for Practice guitar',
            }),
        );
        const quickLogDialog = await screen.findByRole('dialog', {
            name: 'Quick log · Practice guitar',
        });
        const quickLogScope = within(quickLogDialog);
        fireEvent.change(quickLogScope.getByLabelText(/Amount/), {
            target: { value: '20' },
        });
        fireEvent.click(
            quickLogScope.getByRole('button', { name: 'Log activity' }),
        );
        expect(
            await quickLogScope.findByText('Logged +20 minutes'),
        ).toBeVisible();
        fireEvent.click(quickLogScope.getByRole('button', { name: 'Done' }));

        // 4. Visit History & Analytics
        fireEvent.click(screen.getAllByRole('link', { name: 'History' })[0]!);
        expect(
            await screen.findByRole('heading', { name: 'Activity history' }),
        ).toBeVisible();

        fireEvent.click(screen.getAllByRole('link', { name: 'Analytics' })[0]!);
        expect(
            await screen.findByRole('heading', { name: 'Your progress' }),
        ).toBeVisible();

        // 5. Visit Settings & Sign Out
        fireEvent.click(screen.getAllByRole('link', { name: 'Settings' })[0]!);
        expect(
            await screen.findByRole('heading', { name: 'Settings' }),
        ).toBeVisible();

        fireEvent.click(screen.getByRole('button', { name: /Sign out/i }));
        const confirmDialog = await screen.findByRole('dialog', {
            name: 'Sign out of Small Steps?',
        });
        fireEvent.click(
            within(confirmDialog).getByRole('button', { name: 'Sign out' }),
        );

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/login');
        });
    }, 15000);
});
